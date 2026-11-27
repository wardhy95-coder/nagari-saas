import { FormMutasi } from "@/components/kependudukan/FormMutasi";

export default function MutasiPage() {
  const tenantId = "tenant-placeholder";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Mutasi Penduduk</h1>
          <p className="text-slate-600 mt-1">
            Pencatatan kelahiran, kematian, pindah keluar, dan datang.
          </p>
        </div>
        <FormMutasi tenantId={tenantId} />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex justify-end mb-4">
          <button className="text-xs text-slate-500 hover:text-slate-900">
            Tabel Riwayat Mutasi (coming soon)
          </button>
        </div>
        <div className="h-64 flex items-center justify-center text-slate-400">
          Riwayat mutasi akan ditampilkan di sini.
        </div>
      </div>
    </div>
  );
}