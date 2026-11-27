import { db } from "@/db/index";
import { sql } from "drizzle-orm";

interface VerifyPageProps {
  params: { qrToken: string };
}

export default async function VerifyPage({ params }: VerifyPageProps) {
  const { qrToken } = params;

  // Gunakan fungsi SECURITY DEFINER untuk bypass RLS (verifikasi publik tanpa tenant context)
  const [surat] = await db.execute(sql`
    SELECT * FROM verify_surat_by_qr_token(${qrToken}::uuid)
  `);

  const row = (surat as any[])?.[0];
  const isValid = !!row && row.status === "SELESAI" && !!row.document_hash;

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center">
        <div className="mb-6">
          {isValid ? (
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          ) : (
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
          )}
        </div>

        <h1 className="text-2xl font-bold text-slate-900 mb-2">
          {isValid ? "Surat Valid" : "Surat Tidak Valid"}
        </h1>

        {row && (
          <div className="space-y-3 text-left mb-6">
            <div className="flex justify-between border-b pb-2">
              <span className="text-slate-500 text-sm">Nomor Surat</span>
              <span className="font-mono text-sm">{row.nomor_surat}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-slate-500 text-sm">Tanggal Terbit</span>
              <span className="text-sm">{row.tanggal_surat}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-slate-500 text-sm">Status</span>
              <span className={`text-sm font-medium ${row.status === "SELESAI" ? "text-green-600" : "text-red-600"}`}>
                {row.status}
              </span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-slate-500 text-sm">Hash Dokumen</span>
              <span className="font-mono text-xs break-all">{row.document_hash}</span>
            </div>
          </div>
        )}

        {!row && (
          <p className="text-red-600 text-sm mb-6">
            Surat dengan token verifikasi ini tidak ditemukan.
          </p>
        )}

        {!isValid && row && (
          <p className="text-red-600 text-sm mb-6">
            Surat ini belum disetujui atau dokumen tidak valid.
          </p>
        )}

        {isValid && (
          <p className="text-slate-600 text-sm mb-6">
            Dokumen ini sah dan telah diterbitkan oleh pemerintah desa. Hash dokumen dapat diverifikasi untuk memastikan keaslian berkas.
          </p>
        )}

        {row?.data_snapshot && isValid && (
          <details className="mt-6 text-left text-sm border border-slate-200 rounded-lg overflow-hidden">
            <summary className="p-4 bg-slate-50 font-medium cursor-pointer hover:bg-slate-100">
              Lihat Data Snapshot
            </summary>
            <div className="p-4 bg-slate-50/50">
              <pre className="text-xs overflow-x-auto font-mono">{JSON.stringify(row.data_snapshot, null, 2)}</pre>
            </div>
          </details>
        )}
      </div>
    </div>
  );
}