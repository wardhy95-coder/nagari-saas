import { headers } from "next/headers";
import { FormMutasi } from "@/components/kependudukan/FormMutasi";
import { getMutasiList } from "@/app/kependudukan/mutasi/actions";
import { getPendudukOptions } from "@/app/kependudukan/penduduk/actions";
import { mutasiSearchSchema } from "@/lib/validations/mutasi";
import { ExternalLink } from "lucide-react";

export default async function MutasiPage() {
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

  const [pendudukOptions, mutasiData] = await Promise.all([
    getPendudukOptions(tenantId),
    getMutasiList(tenantId, mutasiSearchSchema.parse({ page: 1, pageSize: 25 })),
  ]);

  const jenisLabel: Record<string, string> = {
    LAHIR: "Lahir",
    MATI: "Mati",
    PINDAH_KELUAR: "Pindah Keluar",
    DATANG: "Datang",
  };

  const jenisCls: Record<string, string> = {
    LAHIR: "bg-brand-50 text-brand-600",
    MATI: "bg-red-50 text-red-700",
    PINDAH_KELUAR: "bg-amber-50 text-amber-700",
    DATANG: "bg-emerald-50 text-emerald-700",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-xl text-slate-600">
          Pencatatan kelahiran, kematian, pindah keluar, dan datang.
        </p>
        <FormMutasi tenantId={tenantId} pendudukOptions={pendudukOptions} />
      </div>

      <div className="card-soft overflow-hidden">
        <div className="border-b border-navy-100 px-6 py-4">
          <h2 className="text-lg font-bold tracking-tight text-navy">Riwayat Mutasi</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-canvas text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Tanggal</th>
                <th className="px-4 py-3 font-semibold">Penduduk</th>
                <th className="px-4 py-3 font-semibold">Jenis</th>
                <th className="px-4 py-3 font-semibold">Asal</th>
                <th className="px-4 py-3 font-semibold">Tujuan</th>
                <th className="px-4 py-3 font-semibold">Keterangan</th>
                <th className="px-4 py-3 font-semibold">Bukti</th>
                <th className="px-6 py-3 font-semibold">Dicatat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {mutasiData.data.length === 0 && (
                <tr>
                  <td className="h-28 px-6 py-3 text-center text-slate-500" colSpan={8}>
                    Belum ada riwayat mutasi.
                  </td>
                </tr>
              )}
              {mutasiData.data.map((m) => (
                <tr key={m.id} className="hover:bg-canvas/60">
                  <td className="whitespace-nowrap px-6 py-3 tabular-nums text-navy-700">{m.tanggalMutasi ?? "-"}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-navy">{m.namaLengkap ?? "-"}</p>
                    <p className="font-mono text-xs text-slate-500">{m.nikMasked ?? "-"}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                        jenisCls[m.jenisMutasi] ?? "bg-navy-100 text-navy-700"
                      }`}
                    >
                      {jenisLabel[m.jenisMutasi] ?? m.jenisMutasi}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{m.alamatAsal ?? "-"}</td>
                  <td className="px-4 py-3 text-slate-600">{m.alamatTujuan ?? "-"}</td>
                  <td className="px-4 py-3 text-slate-600">{m.keterangan ?? "-"}</td>
                  <td className="px-4 py-3">
                    {m.buktiFileUrl ? (
                      <a
                        href={m.buktiFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-semibold text-brand-500 hover:text-brand-600"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Lihat
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">-</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-6 py-3 text-xs tabular-nums text-slate-500">
                    {new Date(m.createdAt).toLocaleString("id-ID")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-navy-100 px-6 py-3 text-xs text-slate-500">
          Menampilkan {mutasiData.data.length} dari {mutasiData.total} data
        </div>
      </div>
    </div>
  );
}
