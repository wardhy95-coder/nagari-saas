"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Power, MapPin } from "lucide-react";
import { ubahNama, ubahStatusNagari, ubahWilayahNagari } from "@/app/superadmin/nagari/actions";
import { PilihWilayah } from "@/components/superadmin/PilihWilayah";
import type { WilayahMaster } from "@/lib/superadmin-data";

export function AksiNagari({
  id,
  nama,
  aktif,
  kecamatanId,
  master,
}: {
  id: string;
  nama: string;
  aktif: boolean;
  kecamatanId: string | null;
  master: WilayahMaster;
}) {
  const [editWilayah, setEditWilayah] = useState(false);
  const [kecBaru, setKecBaru] = useState(kecamatanId ?? "");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [pesan, setPesan] = useState<string | null>(null);

  function jalankan(fn: () => Promise<{ ok: boolean; message: string }>) {
    setPesan(null);
    start(async () => {
      const r = await fn();
      setPesan(r.message);
      if (r.ok) router.refresh();
    });
  }

  function onNama() {
    const baru = window.prompt("Nama baru:", nama);
    if (baru === null || baru.trim() === nama) return;
    jalankan(() => ubahNama(id, baru));
  }

  function onStatus() {
    const t = aktif
      ? "Nonaktifkan nagari ini? Subdomainnya tidak akan dikenali sistem."
      : "Aktifkan nagari ini?";
    if (!window.confirm(t)) return;
    jalankan(() => ubahStatusNagari(id, !aktif));
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <button type="button" onClick={onNama} disabled={pending} className="btn-ghost gap-1.5 px-3 py-1.5 text-xs">
          <Pencil className="h-3.5 w-3.5" />
          Ubah nama
        </button>
        <button type="button" onClick={() => setEditWilayah((o) => !o)} disabled={pending} className="btn-ghost gap-1.5 px-3 py-1.5 text-xs">
          <MapPin className="h-3.5 w-3.5" />
          Wilayah
        </button>
        <button type="button" onClick={onStatus} disabled={pending} className="btn-ghost gap-1.5 px-3 py-1.5 text-xs">
          <Power className="h-3.5 w-3.5" />
          {aktif ? "Nonaktifkan" : "Aktifkan"}
        </button>
      </div>
      {editWilayah && (
        <div className="mt-2 grid w-64 gap-2 rounded-xl border border-navy-100 bg-white p-3 text-left">
          <PilihWilayah master={master} awalKecamatan={kecamatanId ?? ""} onChange={setKecBaru} />
          <button
            type="button"
            disabled={pending}
            onClick={() => jalankan(() => ubahWilayahNagari(id, kecBaru || null))}
            className="btn-primary px-3 py-1.5 text-xs"
          >
            Simpan wilayah
          </button>
        </div>
      )}
      {pesan && <p className="max-w-[280px] text-right text-xs text-slate-500">{pesan}</p>}
    </div>
  );
}
