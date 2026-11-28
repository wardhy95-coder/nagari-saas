import { db } from "@/db/index";
import { sql } from "drizzle-orm";
import { CheckCircle, XCircle, FileText, Clock, ShieldCheck, Link2, Copy } from "lucide-react";

interface VerifyPageProps {
  params: { qrToken: string };
}

export default async function VerifyPage({ params }: VerifyPageProps) {
  const { qrToken } = params;

  // Gunakan fungsi SECURITY DEFINER untuk bypass RLS (verifikasi publik tanpa tenant context)
  const result = await db.execute(sql`
    SELECT * FROM verify_surat_by_qr_token(${qrToken}::uuid)
  `);

  const row = (result.rows as any[])?.[0];
  const isValid = !!row && row.status === "SELESAI" && !!row.document_hash;

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-slate-200 p-6 md:p-8">
        <div className="text-center mb-6">
          {isValid ? (
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-9 h-9 text-emerald-600" />
            </div>
          ) : (
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-9 h-9 text-red-600" />
            </div>
          )}
          <h1 className="text-2xl font-bold text-slate-900 mb-1 tabular-nums">
            {isValid ? "Surat Valid" : "Surat Tidak Valid"}
          </h1>
          <p className="text-sm text-slate-600">
            Keaslikan dokumen resmi dapat diverifikasi melalui hash dokumen.
          </p>
        </div>

        {row && (
          <div className="space-y-3 text-left mb-6">
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500 text-sm">Nomor Surat</span>
              <span className="font-mono text-sm tabular-nums">{row.nomor_surat}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500 text-sm">Tanggal Terbit</span>
              <span className="text-sm tabular-nums">{row.tanggal_surat}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500 text-sm">Status</span>
              <span className={`text-sm font-medium ${row.status === "SELESAI" ? "text-emerald-600" : "text-red-600"}`}>
                {row.status}
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500 text-sm">Hash Dokumen</span>
              <span className="font-mono text-xs break-all text-slate-700">
                {row.document_hash}
              </span>
            </div>
          </div>
        )}

        {!row && (
          <p className="text-red-600 text-sm mb-6 text-center">
            Surat dengan token verifikasi ini tidak ditemukan.
          </p>
        )}

        {!isValid && row && (
          <p className="text-red-600 text-sm mb-6 text-center">
            Surat ini belum disetujui atau dokumen tidak valid.
          </p>
        )}

        {isValid && (
          <p className="text-slate-600 text-sm mb-6 text-center">
            Dokumen ini sah dan telah diterbitkan oleh pemerintah desa. Hash dokumen dapat
            diverifikasi untuk memastikan keaslian berkas.
          </p>
        )}

        {row?.data_snapshot && isValid && (
          <details className="mt-6 text-left border border-slate-200 rounded-lg overflow-hidden bg-slate-50/50">
            <summary className="p-4 bg-slate-100 font-medium cursor-pointer hover:bg-slate-200 flex items-center justify-between">
              <span>Lihat Data Snapshot</span>
              <ShieldCheck className="w-4 h-4 text-slate-500" />
            </summary>
            <div className="p-4">
              <pre className="text-xs overflow-x-auto font-mono text-slate-600">
                {JSON.stringify(row.data_snapshot, null, 2)}
              </pre>
            </div>
          </details>
        )}

        {isValid && row && (
          <div className="mt-6 flex gap-2">
            <button
              onClick={() => {
                navigator.clipboard.writeText(row.document_hash);
              }}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-slate-200 rounded-xl text-sm text-slate-700 hover:bg-slate-50 transition"
            >
              <Copy className="w-3 h-3" /> Salin Hash
            </button>
            <a
              href={`/verify/${qrToken}`}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-slate-200 rounded-xl text-sm text-emerald-600 hover:bg-emerald-50 transition"
            >
              <Link2 className="w-3 h-3" /> Bagikan Tautan
            </a>
          </div>
        )}
      </div>
    </div>
  );
}