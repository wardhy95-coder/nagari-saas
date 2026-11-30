"use client";

import { useMemo, useState } from "react";
import type { WilayahMaster } from "@/lib/superadmin-data";

/** Pilihan berantai Provinsi -> Kab/Kota -> Kecamatan. Mengisi input hidden `name` dengan id kecamatan. */
export function PilihWilayah({
  master,
  name = "kecamatanId",
  awalKecamatan = "",
  onChange,
}: {
  master: WilayahMaster;
  name?: string;
  awalKecamatan?: string;
  onChange?: (kecamatanId: string) => void;
}) {
  const kecAwal = master.kecamatan.find((k) => k.id === awalKecamatan);
  const kabAwal = master.kabupaten.find((k) => k.id === kecAwal?.parent);
  const [prov, setProv] = useState(kabAwal?.parent ?? "");
  const [kab, setKab] = useState(kabAwal?.id ?? "");
  const [kec, setKec] = useState(awalKecamatan);

  const kabOpts = useMemo(() => master.kabupaten.filter((k) => k.parent === prov), [master, prov]);
  const kecOpts = useMemo(() => master.kecamatan.filter((k) => k.parent === kab), [master, kab]);

  function set(v: string) {
    setKec(v);
    onChange?.(v);
  }

  return (
    <>
      <input type="hidden" name={name} value={kec} />
      <Sel label="Provinsi" value={prov} onChange={(v) => { setProv(v); setKab(""); set(""); }} opts={master.provinsi} />
      <Sel label="Kabupaten/Kota" value={kab} onChange={(v) => { setKab(v); set(""); }} opts={kabOpts} disabled={!prov} />
      <Sel label="Kecamatan" value={kec} onChange={set} opts={kecOpts} disabled={!kab} />
    </>
  );
}

function Sel({
  label,
  value,
  onChange,
  opts,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  opts: { id: string; nama: string }[];
  disabled?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-navy-700">{label}</label>
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className="input-soft">
        <option value="">Pilih {label.toLowerCase()}</option>
        {opts.map((o) => (
          <option key={o.id} value={o.id}>
            {o.nama}
          </option>
        ))}
      </select>
    </div>
  );
}
