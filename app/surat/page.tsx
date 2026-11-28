import React from "react";
import { headers } from "next/headers";
import { getSuratList, getSuratFilterOptions } from "./actions";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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

export default async function SuratListPage() {
  const headerStore = await headers();
  const tenantId = headerStore.get("x-tenant-id");

  if (!tenantId) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-slate-600">
        <div className="max-w-md">
          <h2 className="text-lg font-bold text-slate-900 mb-2">
            Tenant tidak terdeteksi
          </h2>
          <p className="text-sm">
            Akses melalui subdomain desa, contoh{" "}
            <code className="font-mono text-slate-400">
              sungaipua.localhost:3000
            </code>
            .
          </p>
        </div>
      </div>
    );
  }

  const options = await getSuratFilterOptions(tenantId);
  const { data, total, page, pageSize } = await getSuratList(tenantId, {
    page,
    pageSize,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tabular-nums">Daftar Surat</h1>
          <p className="text-slate-600 mt-1">
            Kelola penerbitan surat resmi dengan penomoran otomatis dan QR Code.
          </p>
        </div>
        <a
          href="/surat/buat"
          className="flex items-center gap-2 px-4 py-2 bg-emerald-700 text-white rounded-xl font-medium hover:bg-emerald-800 transition"
        >
          <FileText className="w-4 h-4" /> + Buat Surat Baru
        </a>
      </div>

      {/* Filter */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Jenis Surat
            </label>
            <select className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white">
              <option value="">Semua</option>
              {options.jenisSurat.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.nama} ({j.kodeKlasifikasi})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Status
            </label>
            <select className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white">
              <option value="">Semua</option>
              {options.statuses.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, " ").toLowerCase()}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white hover:bg-slate-50">
              Cari
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20">Nomor Surat</TableHead>
              <TableHead className="w-24">Tanggal</TableHead>
              <TableHead>Jenis Surat</TableHead>
              <TableHead className="w-20">Pemohon</TableHead>
              <TableHead className="w-20">Status</TableHead>
              <TableHead className="w-32">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                  Belum ada data surat.
                </TableCell>
              </TableRow>
            ) : (
              data.map((surat) => (
                <TableRow key={surat.id}>
                  <TableCell className="font-mono text-sm tabular-nums">
                    {surat.nomorSurat}
                  </TableCell>
                  <TableCell className="text-sm">{surat.tanggalSurat}</TableCell>
                  <TableCell className="text-sm">
                    {surat.jenisSurat?.nama || "-"}
                  </TableCell>
                  <TableCell className="text-sm">
                    {surat.penduduk?.namaLengkap || "-"}
                  </TableCell>
                  <TableCell className="text-sm">{statusBadge(surat.status)}</TableCell>
                  <TableCell className="text-sm flex gap-2">
                    <a
                      href={`/surat/${surat.id}`}
                      className="text-emerald-600 hover:underline text-sm"
                    >
                      Detail
                    </a>
                    {surat.status === "SELESAI" && (
                      <a
                        href={`/surat/${surat.id}/cetak`}
                        className="text-emerald-600 hover:underline text-sm"
                      >
                        Cetak
                      </a>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {total > pageSize && (
        <div className="flex items-center justify-between text-sm text-slate-600">
          <p>
            Menampilkan {((page - 1) * pageSize + 1).toLocaleString()}-{" "}
            {Math.min(page * pageSize, total).toLocaleString()} dari{" "}
            {total.toLocaleString()} data
          </p>
          <div className="flex gap-2">
            <button
              disabled={page === 1}
              className="px-3 py-1 border rounded-lg disabled:opacity-50"
            >
              Sebelumnya
            </button>
            <button
              disabled={page * pageSize >= total}
              className="px-3 py-1 border rounded-lg disabled:opacity-50"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}