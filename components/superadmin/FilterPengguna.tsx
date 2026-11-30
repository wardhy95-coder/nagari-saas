"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, RotateCcw } from "lucide-react";
import type { OpsiWilayah } from "@/lib/superadmin-data";

type Nagari = { id: string; nama: string; prov: string; kab: string; kec: string };
type Opsi = {
  provinsi: OpsiWilayah[];
  kabupaten: OpsiWilayah[];
  kecamatan: OpsiWilayah[];
  nagari: Nagari[];
};
type Nilai = { provinsi: string; kabupaten: string; kecamatan: string; nagari: string; peran: string; q: string };

const PERAN = [
  { kode: "WALI_NAGARI", label: "Wali Nagari" },
  { kode: "SEKRETARIS", label: "Sekretaris" },
  { kode: "KAUR", label: "Kaur" },
  { kode: "KEPALA_JORONG", label: "Kepala Jorong" },
  { kode: "OPERATOR", label: "Operator" },
];

export function FilterPengguna({ opsi, awal }: { opsi: Opsi; awal: Nilai }) {
  const router = useRouter();
  const [v, setV] = useState<Nilai>(awal);

  const kab = useMemo(
    () => opsi.kabupaten.filter((o) => !v.provinsi || o.parent === v.provinsi),
    [opsi, v.provinsi]
  );
  const kec = useMemo(
    () => opsi.kecamatan.filter((o) => !v.kabupaten || o.parent === v.kabupaten),
    [opsi, v.kabupaten]
  );
  const nag = useMemo(
    () =>
      opsi.nagari.filter(
        (n) =>
          (!v.provinsi || n.prov === v.provinsi) &&
          (!v.kabupaten || n.kab === v.kabupaten) &&
          (!v.kecamatan || n.kec === v.kecamatan)
      ),
    [opsi, v.provinsi, v.kabupaten, v.kecamatan]
  );

  function terapkan(e: React.FormEvent) {
    e.preventDefault();
    const sp = new URLSearchParams();
    (Object.keys(v) as (keyof Nilai)[]).forEach((k) => v[k] && sp.set(k, v[k]));
    router.push(`/superadmin/pengguna${sp.size ? `?${sp}` : ""}`);
  }

  return (
    <form onSubmit={terapkan} className="card-soft grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
      <Sel label="Provinsi" value={v.provinsi} onChange={(x) => setV({ ...v, provinsi: x, kabupaten: "", kecamatan: "", nagari: "" })} opts={opsi.provinsi} />
      <Sel label="Kabupaten/Kota" value={v.kabupaten} onChange={(x) => setV({ ...v, kabupaten: x, kecamatan: "", nagari: "" })} opts={kab} />
      <Sel label="Kecamatan" value={v.kecamatan} onChange={(x) => setV({ ...v, kecamatan: x, nagari: "" })} opts={kec} />
      <Sel label="Nagari" value={v.nagari} onChange={(x) => setV({ ...v, nagari: x })} opts={nag} />
      <Sel
        label="Peran"
        value={v.peran}
        onChange={(x) => setV({ ...v, peran: x })}
        opts={PERAN.map((p) => ({ id: p.kode, nama: p.label }))}
      />
      <div className="sm:col-span-1 lg:col-span-2">
        <label className="mb-1.5 block text-xs font-medium text-slate-500">Cari nama / email</label>
        <input
          value={v.q}
          onChange={(e) => setV({ ...v, q: e.target.value })}
          className="input-soft"
          placeholder="Ketik lalu tekan Terapkan"
        />
      </div>
      <div className="flex items-end gap-2">
        <button type="submit" className="btn-primary flex-1 gap-2">
          <Search className="h-4 w-4" />
          Terapkan
        </button>
        <button
          type="button"
          className="btn-ghost gap-2"
          onClick={() => router.push("/superadmin/pengguna")}
          aria-label="Reset filter"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}

function Sel({
  label,
  value,
  onChange,
  opts,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  opts: { id: string; nama: string }[];
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-slate-500">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="input-soft">
        <option value="">Semua</option>
        {opts.map((o) => (
          <option key={o.id} value={o.id}>
            {o.nama}
          </option>
        ))}
      </select>
    </div>
  );
}
