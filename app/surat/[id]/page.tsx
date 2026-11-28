import React from "react";
import { headers } from "next/headers";
import { getSuratById, approveSurat, printSurat } from "../actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle, Clock, AlertCircle, RefreshCw, FileText } from "lucide-react";

function statusBadge(status: string) {
  const variants: Record<string, { variant: string; label: string; Icon: any }> = {
    DRAFT: { variant: "outline", label: "Draft", Icon: RefreshCw },
    MENUNGGU_PERIKSA: { variant: "blue", label: "Menunggu Periksa", Icon: Clock },
    MENUNGGU_TTD: { variant: "yellow", label: "Menunggu TTD", Icon: Clock },
    SELESAI: { variant: "emerald", label: "Selesai", Icon: CheckCircle },
    DITOLAK: { variant: "error", label: "Ditolak", Icon: AlertCircle },
  };
  const conf = variants[status] || { variant: "outline", label: status, Icon: FileText };
  return (
    <Badge variant={conf.variant as any} className="flex items-center gap-1.5">
      {conf.Icon ? React.createElement(conf.Icon as any, { className: "w-3 h-3" }) : null}
      {conf.label}
    </Badge>
  );
}

export default async function SuratDetailPage({ params }: { params: { id: string } }) {
  const headerStore = await headers();
  const tenantId = headerStore.get("x-tenant-id");

  if (!tenantId) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-slate-600">
        <div className="max-w-md">
          <h2 className="text-lg font-bold text-slate-900 mb-2">
            Tenant tidak terdeteksi
          </h2>
        </div>
      </div>
    );
  }

  const surat = await getSuratById(tenantId, params.id);

  if (!surat) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-slate-600">
        <div className="max-w-md">
          <h2 className="text-lg font-bold text-slate-900 mb-2">Surat tidak ditemukan</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tabular-nums">Detail Surat</h1>
          <p className="text-slate-600 mt-1">
            Nomor: <span className="font-mono tabular-nums">{surat.nomorSurat}</span>
          </p>
        </div>
        <div className="flex gap-2">
          {surat.status === "DRAFT" && (
            <Button onClick={() => {}}>Kirim untuk Disetujui</Button>
          )}
          {surat.status === "SELESAI" && (
            <Button variant="outline" onClick={() => window.print()}>
              Cetak PDF
            </Button>
          )}
          <a href="/surat" className="px-4 py-2 border rounded-lg text-slate-600 hover:bg-slate-100">
            Kembali
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Informasi Surat</h2>
          <table className="w-full text-sm">
            <tbody>
              <tr>
                <td className="py-2 text-slate-500 w-1/3">Jenis Surat</td>
                <td className="py-2">{surat.jenisSurat?.nama || "-"}</td>
              </tr>
              <tr>
                <td className="py-2 text-slate-500">Nomor Surat</td>
                <td className="py-2 font-mono">{surat.nomorSurat}</td>
              </tr>
              <tr>
                <td className="py-2 text-slate-500">Tanggal</td>
                <td className="py-2">{surat.tanggalSurat}</td>
              </tr>
              <tr>
                <td className="py-2 text-slate-500">Keperluan</td>
                <td className="py-2">{surat.keperluan || "-"}</td>
              </tr>
              <tr>
                <td className="py-2 text-slate-500">Status</td>
                <td className="py-2">{statusBadge(surat.status)}</td>
              </tr>
              <tr>
                <td className="py-2 text-slate-500">Metode TTD</td>
                <td className="py-2">{surat.metodeTtd}</td>
              </tr>
              <tr>
                <td className="py-2 text-slate-500">QR Token</td>
                <td className="py-2 font-mono text-xs break-all">{surat.qrToken}</td>
              </tr>
              {surat.documentHash && (
                <tr>
                  <td className="py-2 text-slate-500">Document Hash</td>
                  <td className="py-2 font-mono text-xs break-all">{surat.documentHash}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Data Pemohon</h2>
          <table className="w-full text-sm">
            <tbody>
              <tr>
                <td className="py-2 text-slate-500 w-1/3">Nama</td>
                <td className="py-2">{surat.penduduk?.namaLengkap || "-"}</td>
              </tr>
              <tr>
                <td className="py-2 text-slate-500">NIK (Masked)</td>
                <td className="py-2">{surat.penduduk?.nikMasked || "-"}</td>
              </tr>
            </tbody>
          </table>

          {(surat.dataSnapshot as Record<string, unknown>) && (
            <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
              <h3 className="text-sm font-medium text-slate-700 mb-2">Data Snapshot (Simpan saat disetujui)</h3>
              <pre className="text-xs overflow-x-auto">{JSON.stringify(surat.dataSnapshot as Record<string, unknown>, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>

      {surat.status === "DRAFT" && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Persetujuan</h2>
          <p className="text-sm text-slate-600 mb-4">
            Surat ini masih dalam status draft. Ajukan persetujuan untuk menghasilkan PDF dan QR Code.
          </p>
          <div className="flex gap-3">
            <Button
              onClick={() => {
                // TODO: Implement approve flow
              }}
            >
              Ajukan Persetujuan
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}