import Link from "next/link";
import { sql } from "drizzle-orm";
import { CheckCircle2, XCircle, ArrowLeft } from "lucide-react";
import { db } from "@/db/index";
import { CopyHash } from "@/components/surat/CopyHash";

export const dynamic = "force-dynamic";

const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Halaman publik. HANYA menampilkan nomor, tanggal, status, dan hash dokumen.
 * Data pemohon (termasuk snapshot) sengaja tidak ditampilkan.
 */
export default async function VerifyPage({ params }: { params: { qrToken: string } }) {
  const { qrToken } = params;

  let row: Record<string, any> | undefined;
  if (uuidRe.test(qrToken)) {
    // Fungsi SECURITY DEFINER agar verifikasi publik dapat melewati RLS.
    const result = await db.execute(sql`SELECT * FROM verify_surat_by_qr_token(${qrToken}::uuid)`);
    row = (result.rows as any[])?.[0];
  }

  const valid = !!row && row.status === "SELESAI" && !!row.document_hash;

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <div className="w-full max-w-md">
        <div className="card-soft p-6 sm:p-8">
          <div
            className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full ${
              valid ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
            }`}
          >
            {valid ? <CheckCircle2 className="h-9 w-9" /> : <XCircle className="h-9 w-9" />}
          </div>
          <h1 className="text-center text-2xl font-bold text-navy">{valid ? "Surat Valid" : "Surat Tidak Valid"}</h1>
          <p className="mb-6 mt-2 text-center text-sm text-slate-600">
            {valid
              ? "Dokumen ini diterbitkan resmi. Cocokkan hash di bawah dengan hash pada berkas."
              : row
              ? "Surat ini belum disetujui atau dokumennya tidak valid."
              : "Surat dengan token ini tidak ditemukan."}
          </p>

          {row && (
            <dl className="divide-y divide-navy-100 rounded-xl border border-navy-100 px-4 text-sm">
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-slate-500">Nomor surat</dt>
                <dd className="font-mono text-xs tabular-nums text-navy">{row.nomor_surat}</dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-slate-500">Tanggal terbit</dt>
                <dd className="tabular-nums text-navy">{row.tanggal_surat}</dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-slate-500">Status</dt>
                <dd className={`font-semibold ${row.status === "SELESAI" ? "text-emerald-600" : "text-red-600"}`}>
                  {row.status}
                </dd>
              </div>
              {row.document_hash && (
                <div className="py-3">
                  <dt className="mb-1 text-slate-500">Hash dokumen</dt>
                  <dd className="break-all font-mono text-xs text-navy">{row.document_hash}</dd>
                </div>
              )}
            </dl>
          )}

          {valid && row?.document_hash && (
            <div className="mt-5">
              <CopyHash value={row.document_hash} />
            </div>
          )}
        </div>
        <Link href="/verify" className="mt-4 flex items-center justify-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-500">
          <ArrowLeft className="h-4 w-4" /> Periksa surat lain
        </Link>
      </div>
    </div>
  );
}
