import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db/index";
import { eq, and, isNull } from "drizzle-orm";
import { penduduk, logAktivitas } from "@/db/schema";
import { withTenant } from "@/db/tenant";
import { requireAuth } from "@/lib/auth-session";
import { hashIdentifier, encryptPII, maskNik } from "@/lib/crypto";
import { PERMISSION } from "@/lib/rbac";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(PERMISSION.PENDUDUK_CREATE);
    const tenantId = auth.tenantId;
    const actorRole = auth.role;
    const { data } = await req.json();

    if (!Array.isArray(data) || data.length === 0) {
      return NextResponse.json({ error: "Data kosong" }, { status: 400 });
    }

    let success = 0;
    let failed = 0;

    // Proses dalam chunk 500 baris per transaksi RLS (Aturan: batch upsert)
    const CHUNK = 500;
    for (let i = 0; i < data.length; i += CHUNK) {
      const chunk = data.slice(i, i + CHUNK);

      await withTenant(tenantId, async (tx) => {
        for (const row of chunk) {
          try {
            const nikHash = hashIdentifier(row.nik);
            const nikEncrypted = encryptPII(row.nik);
            const nikMaskedVal = maskNik(row.nik);

            let noKkHash: string | null = null;
            let noKkEncrypted: string | null = null;
            if (row.noKk) {
              noKkHash = hashIdentifier(row.noKk);
              noKkEncrypted = encryptPII(row.noKk);
            }

            // Cek duplikasi NIK (blind index)
            const existing = await tx
              .select({ id: penduduk.id })
              .from(penduduk)
              .where(
                and(
                  eq(penduduk.nikHash, nikHash!),
                  isNull(penduduk.deletedAt)
                )
              )
              .limit(1);

            if (existing.length > 0) {
              failed++;
              continue;
            }

            await tx.insert(penduduk).values({
              tenantId,
              nikHash: nikHash!,
              nikEncrypted: nikEncrypted!,
              nikMasked: nikMaskedVal!,
              namaLengkap: row.namaLengkap,
              jenisKelamin: row.jenisKelamin,
              tempatLahir: row.tempatLahir ?? null,
              tanggalLahir: row.tanggalLahir ?? null,
              agama: row.agama ?? null,
              pendidikan: row.pendidikan ?? null,
              pekerjaan: row.pekerjaan ?? null,
              statusPerkawinan: row.statusPerkawinan ?? null,
              hubunganKeluarga: row.hubunganKeluarga ?? null,
              suku: row.suku ?? null,
              statusHidup: row.statusHidup ?? "HIDUP",
              rtId: row.rtId ?? null,
              rwId: row.rwId ?? null,
              subWilayahId: row.subWilayahId ?? null,
            });

            success++;
          } catch (err) {
            failed++;
          }
        }

        // Audit log IMPORT_EXCEL_PENDUDUK per chunk
        await tx.insert(logAktivitas).values({
          tenantId,
          userId: auth.pengguna.id,
          actorRole,
          eventType: "IMPORT_EXCEL_PENDUDUK" as any,
          targetTable: "penduduk",
          oldValues: null,
          newValues: {
            chunkStart: i,
            chunkSize: chunk.length,
            successInChunk: success,
            failedInChunk: failed,
          },
        });
      });
    }

    return NextResponse.json({ success, failed });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}