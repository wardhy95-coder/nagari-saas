import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db/index";
import { eq, and, isNull } from "drizzle-orm";
import { penduduk, logAktivitas } from "@/db/schema";
import { withTenant } from "@/db/tenant";
import { requireAuth } from "@/lib/auth-session";
import { hashIdentifier, encryptPII, maskNik } from "@/lib/crypto";
import { PERMISSION } from "@/lib/rbac";
import { headers } from "next/headers";
import { importRowSchema } from "@/lib/validations/import";

export const dynamic = "force-dynamic";

const CHUNK = 500;
const ERROR_SAMPLE_LIMIT = 50;

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(PERMISSION.PENDUDUK_CREATE);
    const tenantId = auth.tenantId;
    const actorRole = auth.role;
    const headerStore = await headers();

    let body: { rows: unknown[] };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Body JSON tidak valid" }, { status: 400 });
    }

    const rows = body.rows;
    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ error: "Data kosong" }, { status: 400 });
    }

    const results: { row: number; ok: boolean; error?: string }[] = [];
    const seenNik = new Set<string>(); // deteksi duplikasi NIK dalam satu berkas (HMAC-SHA256)
    let success = 0;
    let failed = 0;

    // Proses per chunk 500 baris dalam satu transaksi RLS (isolasi tenant)
    for (let i = 0; i < rows.length; i += CHUNK) {
      const chunk = rows.slice(i, i + CHUNK);

      await withTenant(tenantId, async (tx) => {
        for (let j = 0; j < chunk.length; j++) {
          const raw = chunk[j];
          const rowNum = i + j + 1;


          // 1. Validasi skema Zod per baris
          const parsed = importRowSchema.safeParse(raw);
          if (!parsed.success) {
            failed += 1;
            results.push({
              row: rowNum,
              ok: false,
              error:
                Object.values(parsed.error.flatten().fieldErrors)
                  .flat()
                  .join("; ") || "Validasi gagal",
            });
            continue;
          }

          const values = parsed.data;
          const nikHash = hashIdentifier(values.nik);

          // 2. Keunikan HMAC-SHA256 NIK dalam berkas yang sama
          if (seenNik.has(nikHash!)) {
            failed += 1;
            results.push({
              row: rowNum,
              ok: false,
              error: `NIK ${values.nik} duplikasi dalam berkas impor`,
            });
            continue;
          }
          seenNik.add(nikHash!);

          // 3. Keunikan NIK terhadap database (blind index)
          const existing = await tx
            .select({ id: penduduk.id })
            .from(penduduk)
            .where(
              and(eq(penduduk.nikHash, nikHash!), isNull(penduduk.deletedAt))
            )
            .limit(1);

          if (existing.length > 0) {
            failed += 1;
            results.push({
              row: rowNum,
              ok: false,
              error: `NIK ${values.nik} sudah terdaftar`,
            });
            continue;
          }

          // 4. Simpan baris (chunk upsert dalam transaksi RLS)
          try {
            const nikEncrypted = encryptPII(values.nik);
            const nikMaskedVal = maskNik(values.nik);

            let noKkHash: string | null = null;
            let noKkEncrypted: string | null = null;
            if (values.noKk) {
              noKkHash = hashIdentifier(values.noKk);
              noKkEncrypted = encryptPII(values.noKk);
            }

            await (tx as any).insert(penduduk).values({
              tenantId,
              nikHash: nikHash!,
              nikEncrypted: nikEncrypted!,
              nikMasked: nikMaskedVal!,
              namaLengkap: values.namaLengkap,
              jenisKelamin: values.jenisKelamin,
              tempatLahir: values.tempatLahir ?? null,
              tanggalLahir: values.tanggalLahir ?? null,
              agama: values.agama ?? null,
              pendidikan: values.pendidikan ?? null,
              pekerjaan: values.pekerjaan ?? null,
              statusPerkawinan: values.statusPerkawinan ?? null,
              hubunganKeluarga: values.hubunganKeluarga ?? null,
              suku: values.suku ?? null,
              statusHidup: values.statusHidup ?? "HIDUP",
              rtId: values.rtId ?? null,
              rwId: values.rwId ?? null,
              subWilayahId: values.subWilayahId ?? null,
            });

            success += 1;
            results.push({ row: rowNum, ok: true });
          } catch (err: any) {
            failed += 1;
            results.push({
              row: rowNum,
              ok: false,
              error: err.message ?? "Gagal menyimpan baris",
            });
          }
        }
      });
    }

    // Audit log IMPORT_EXCEL_PENDUDUK sekali untuk seluruh pekerjaan impor
    await withTenant(tenantId, async (tx) => {
      await (tx as any).insert(logAktivitas).values({
        tenantId,
        userId: auth.pengguna.id,
        actorRole,
        eventType: "IMPORT_EXCEL_PENDUDUK" as any,
        targetTable: "penduduk",
        oldValues: null,
        newValues: {
          totalRows: rows.length,
          success,
          failed,
          errors: results.filter((r) => !r.ok).slice(0, ERROR_SAMPLE_LIMIT),
        },
        ipAddress: headerStore.get("x-forwarded-for") ?? null,
        userAgent: headerStore.get("user-agent") ?? null,
      });
    });

    return NextResponse.json({
      success,
      failed,
      total: rows.length,
      errors: results.filter((r) => !r.ok).slice(0, ERROR_SAMPLE_LIMIT),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}