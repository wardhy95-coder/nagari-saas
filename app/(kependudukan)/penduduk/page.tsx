import { DataGridPenduduk } from "@/components/kependudukan/DataGridPenduduk";
import { FormPenduduk } from "@/components/kependudukan/FormPenduduk";

export default function PendudukPage() {
  const tenantId = "tenant-placeholder"; // diisi oleh middleware / server component wrapper

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Data Penduduk</h1>
          <p className="text-slate-600 mt-1">
            Kelola data kependudukan desa/nagari dengan isolasi multi-tenant.
          </p>
        </div>
        <FormPenduduk tenantId={tenantId} />
      </div>

      <DataGridPenduduk tenantId={tenantId} />
    </div>
  );
}