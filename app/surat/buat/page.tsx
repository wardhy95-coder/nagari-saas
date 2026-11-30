import { headers } from "next/headers";
import { getSuratFilterOptions } from "../actions";
import { getPendudukOptions } from "@/app/kependudukan/penduduk/actions";
import { BuatSuratForm } from "@/components/surat/BuatSuratForm";

export const dynamic = "force-dynamic";

export default async function BuatSuratPage() {
  const headerStore = await headers();
  const tenantId = headerStore.get("x-tenant-id");

  if (!tenantId) {
    return (
      <div className="card-soft p-8 text-slate-600">
        <h2 className="mb-2 text-lg font-bold text-navy">Nagari tidak terdeteksi</h2>
        <p className="text-sm">
          Akses melalui subdomain nagari, contoh{" "}
          <code className="font-mono text-slate-500">nagari-ujicoba.localhost:3000</code>.
        </p>
      </div>
    );
  }

  const [opsi, pemohon] = await Promise.all([getSuratFilterOptions(tenantId), getPendudukOptions(tenantId)]);

  return (
    <div className="space-y-6">
      <p className="max-w-xl text-slate-600">
        Pilih jenis surat dan pemohon. Nomor surat dibuat otomatis, dan NIK pemohon hanya tampil masked.
      </p>
      <BuatSuratForm jenis={opsi.jenisSurat} pemohon={pemohon} />
    </div>
  );
}
