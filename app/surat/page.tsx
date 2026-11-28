import React from "react";
import { headers } from "next/headers";
import { getSuratList, getSuratFilterOptions } from "./actions";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle, Clock, AlertCircle, RefreshCw, FileText, ArrowRight } from "lucide-react";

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
  const page = 1;
  const pageSize = 20;
  const { data, total } = await getSuratList(tenantId, {
    page,
    pageSize,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tabular-nums tracking-tight">Daftar Surat</h1>
          <p className="text-slate-600 mt-2">
            Kelola penerbitan surat resmi dengan penomoran otomatis dan QR Code.
          </p>
        </div>
        <a
          href="/surat/buat"
          className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 rounded-xl shadow-soft hover:bg-emerald-800 hover:shadow-soft-lg transition-all duration-200"
        >
          <FileText className="w-4 h-4" /> Buat Surat Baru
        </a>
      </div>

      {/* Filter */}
      <div className="card-soft p-5">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">
              Jenis Surat
            </label>
            <select className="w-full input-soft bg-white">
              <option value="">Semua</option>
              {options.jenisSurat.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.nama} ({j.kodeKlasifikasi})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">
              Status
            </label>
            <select className="w-full input-soft bg-white">
              <option value="">Semua</option>
              {options.statuses.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, " ").toLowerCase()}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end pt-2">
            <button className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-emerald-700 bg-emerald-50 rounded-xl border border-emerald-100 hover:bg-emerald-100 transition-all duration-200">
              <ArrowRight className="w-3 h-3" /> Cari
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card-soft overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                <TableHead className="w-20 px-6 py-4">Nomor Surat</TableHead>
                <TableHead className="w-24 px-6 py-4">Tanggal</TableHead>
                <TableHead className="px-6 py-4">Jenis Surat</TableHead>
                <TableHead className="w-24 px-6 py-4">Pemohon</TableHead>
                <TableHead className="w-20 px-6 py-4">Status</TableHead>
                <TableHead className="w-28 px-6 py-4 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-slate-500">
                    Belum ada data surat.
                  </TableCell>
                </TableRow>
              ) : (
                data.map((surat) => (
                  <TableRow
                    key={surat.id}
                    className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                  >
                    <TableCell className="px-6 py-4 font-mono text-sm text-slate-700 tabular-nums">
                      {surat.nomorSurat}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-sm text-slate-600">
                      {surat.tanggalSurat}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-sm text-slate-700">
                      {surat.jenisSurat?.nama || "-"}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-sm font-medium text-slate-900">
                      {surat.penduduk?.namaLengkap || "-"}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-sm">{statusBadge(surat.status)}</TableCell>
                    <TableCell className="px-6 py-4 text-sm flex gap-2 justify-end">
                      <a
                        href={`/surat/${surat.id}`}
                        className="flex items-center gap-1.5 text-emerald-600 hover:text-emerald-700 font-medium transition-colors"
                      >
                        <ArrowRight className="w-3 h-3" /> Detail
                      </a>
                      {surat.status === "SELESAI" && (
                        <a
                          href={`/surat/${surat.id}/cetak`}
                          className="flex items-center gap-1.5 text-slate-500 hover:text-slate-700 font-medium transition-colors"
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
      </div>

      {/* Pagination */}
      {total > pageSize && (
        <div className="flex items-center justify-between text-sm text-slate-600 mt-2">
          <p className="font-medium">
            Menampilkan {((page - 1) * pageSize + 1).toLocaleString()}-{" "}
            {Math.min(page * pageSize, total).toLocaleString()} dari{" "}
            {total.toLocaleString()} data
          </p>
          <div className="flex gap-2">
            <button
              disabled={page === 1}
              className="px-4 py-2 text-sm font-medium border border-slate-200 rounded-xl bg-white disabled:opacity-50 disabled:pointer-events-none hover:bg-slate-50 transition-colors"
            >
              Sebelumnya
            </button>
            <button
              disabled={page * pageSize >= total}
              className="px-4 py-2 text-sm font-medium border border-slate-200 rounded-xl bg-white disabled:opacity-50 disabled:pointer-events-none hover:bg-slate-50 transition-colors"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}