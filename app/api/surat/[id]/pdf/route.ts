import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { withTenant } from "@/db/tenant";
import { suratKeluar, logAktivitas } from "@/db/schema";
import { requireAuth } from "@/lib/auth-session";
import { PERMISSION } from "@/lib/rbac";
import { renderSnapshotPdf, type SuratSnapshot } from "@/lib/surat/render";

export const runtime = "nodejs";

/**
 * Unduh PDF surat SELESAI. Dirender ulang dari snapshot (bukan dari data penduduk terkini),
 * lalu hash-nya dibandingkan dengan document_hash saat surat disetujui.
 * Setiap unduhan mendekripsi NIK, sehingga dicatat di log_aktivitas.
 */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const id = z.string().uuid().safeParse(params.id);
  if (!id.success) return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });

  let auth;
  try {
    auth = await requireAuth(PERMISSION.SURAT_READ);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Tidak diizinkan.";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("UNAUTH") ? 401 : 403 });
  }

  try {
    const hasil = await withTenant(auth.tenantId, async (tx) => {
      const [row] = await tx
        .select({
          status: suratKeluar.status,
          snapshot: suratKeluar.dataSnapshot,
          documentHash: suratKeluar.documentHash,
          nomorSurat: suratKeluar.nomorSurat,
        })
        .from(suratKeluar)
        .where(and(eq(suratKeluar.id, id.data), eq(suratKeluar.tenantId, auth.tenantId), isNull(suratKeluar.deletedAt)))
        .limit(1);

      if (!row) return { error: "Surat tidak ditemukan.", status: 404 as const };
      if (row.status !== "SELESAI") return { error: "Hanya surat SELESAI yang dapat diunduh.", status: 409 as const };

      const snap = row.snapshot as Partial<SuratSnapshot> | null;
      if (!snap || snap.version !== 2) {
        return { error: "Snapshot surat tidak tersedia. Terbitkan ulang surat ini.", status: 422 as const };
      }

      const { buffer, documentHash } = await renderSnapshotPdf(snap as SuratSnapshot);

      await tx.insert(logAktivitas).values({
        tenantId: auth.tenantId,
        userId: auth.pengguna.id,
        actorRole: auth.role,
        eventType: "DECRYPT_NIK",
        targetTable: "surat_keluar",
        targetId: id.data,
        newValues: { aksi: "DECRYPT_NIK_FOR_PDF" },
      });
      await tx.insert(logAktivitas).values({
        tenantId: auth.tenantId,
        userId: auth.pengguna.id,
        actorRole: auth.role,
        eventType: "PRINT_PDF",
        targetTable: "surat_keluar",
        targetId: id.data,
        newValues: { nomorSurat: row.nomorSurat, hashCocok: documentHash === row.documentHash },
      });

      return { buffer, cocok: documentHash === row.documentHash, nomor: row.nomorSurat };
    });

    if ("error" in hasil) return NextResponse.json({ error: hasil.error }, { status: hasil.status });

    const nama = `surat-${hasil.nomor.replace(/[^0-9A-Za-z]+/g, "-")}.pdf`;
    return new NextResponse(new Uint8Array(hasil.buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${nama}"`,
        "Cache-Control": "private, no-store",
        "X-Document-Hash-Match": hasil.cocok ? "true" : "false",
      },
    });
  } catch {
    return NextResponse.json({ error: "Gagal membuat PDF." }, { status: 500 });
  }
}
