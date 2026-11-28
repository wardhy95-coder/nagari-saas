import { headers } from "next/headers";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FormMutasi } from "@/components/kependudukan/FormMutasi";
import { getMutasiList } from "@/app/kependudukan/mutasi/actions";
import { getPendudukOptions } from "@/app/kependudukan/penduduk/actions";
import { mutasiSearchSchema } from "@/lib/validations/mutasi";
import { Plus, ExternalLink } from "lucide-react";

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
  const jenisVariant: Record<string, string> = {
    LAHIR: "blue",
    MATI: "red",
    PINDAH_KELUAR: "yellow",
    DATANG: "emerald",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tabular-nums">Mutasi Penduduk</h1>
          <p className="text-slate-600 mt-1">
            Pencatatan kelahiran, kematian, pindah keluar, dan datang.
          </p>
        </div>
        <FormMutasi tenantId={tenantId} pendudukOptions={pendudukOptions} />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900 tabular-nums">Riwayat Mutasi</h2>
          <Button variant="outline" size="sm">
            <Plus className="w-4 h-4 mr-2" /> Catat Mutasi Baru
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-600">
                <th className="p-3 border">Tanggal</th>
                <th className="p-3 border">NIK (Masked)</th>
                <th className="p-3 border">Nama Lengkap</th>
                <th className="p-3 border">Jenis Mutasi</th>
                <th className="p-3 border">Alamat Asal</th>
                <th className="p-3 border">Alamat Tujuan</th>
                <th className="p-3 border">Keterangan</th>
                <th className="p-3 border">Bukti</th>
                <th className="p-3 border">Dicatat</th>
              </tr>
            </thead>
            <tbody>
              {mutasiData.data.length === 0 && (
                <tr>
                  <td className="p-3 h-24 text-center text-slate-500" colSpan={9}>
                    Belum ada riwayat mutasi.
                  </td>
                </tr>
              )}
              {mutasiData.data.map((m) => (
                <tr key={m.id} className="border-b hover:bg-slate-50">
                  <td className="p-3 font-mono">{m.tanggalMutasi ?? "-"}</td>
                  <td className="p-3 font-mono text-slate-700">
                    {m.nikMasked ?? "-"}
                  </td>
                  <td className="p-3 font-medium">{m.namaLengkap ?? "-"}</td>
                  <td className="p-3">
                    <Badge variant={jenisVariant[m.jenisMutasi] as any}>
                      {jenisLabel[m.jenisMutasi] ?? m.jenisMutasi}
                    </Badge>
                  </td>
                  <td className="p-3 text-slate-600">{m.alamatAsal ?? "-"}</td>
                  <td className="p-3 text-slate-600">{m.alamatTujuan ?? "-"}</td>
                  <td className="p-3 text-slate-600">{m.keterangan ?? "-"}</td>
                  <td className="p-3">
                    {m.buktiFileUrl ? (
                      <a
                        href={m.buktiFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-emerald-600 hover:underline flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" /> Lihat
                      </a>
                    ) : (
                      <span className="text-slate-400 text-xs">-</span>
                    )}
                  </td>
                  <td className="p-3 font-mono text-xs text-slate-500">
                    {new Date(m.createdAt).toLocaleString("id-ID")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-2 text-xs text-slate-500">
          Menampilkan {mutasiData.data.length} dari {mutasiData.total} data
        </div>
      </div>
    </div>
  );
}