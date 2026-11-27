import { headers } from "next/headers";
import { DataGridPenduduk } from "@/components/kependudukan/DataGridPenduduk";
import { FormPenduduk } from "@/components/kependudukan/FormPenduduk";
import { getPendudukFilterOptions } from "@/app/(kependudukan)/penduduk/actions";

export default async function PendudukPage() {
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

  const options = await getPendudukFilterOptions(tenantId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Data Penduduk</h1>
          <p className="text-slate-600 mt-1">
            Kelola data kependudukan desa/nagari dengan isolasi multi-tenant.
          </p>
        </div>
        <FormPenduduk tenantId={tenantId} options={options} />
      </div>

      <DataGridPenduduk tenantId={tenantId} options={options} />
    </div>
  );
}