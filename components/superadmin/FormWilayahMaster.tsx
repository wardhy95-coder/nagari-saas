"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Loader2 } from "lucide-react";
import { tambahWilayahMaster } from "@/app/superadmin/nagari/actions";
import type { WilayahMaster } from "@/lib/superadmin-data";

type Level = "provinsi" | "kabupaten" | "kecamatan";

export function FormWilayahMaster({ master }: { master: WilayahMaster }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [level, setLevel] = useState<Level>("provinsi");
  const [pending, start] = useTransition();
  const [pesan, setPesan] = useState<{ ok: boolean; text: string } | null>(null);

  const induk = level === "kabupaten" ? master.provinsi : level === "kecamatan" ? master.kabupaten : [];

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setPesan(null);
    start(async () => {
      const r = await tambahWilayahMaster({
        level,
        parentId: fd.get("parentId"),
        kode: fd.get("kode"),
        nama: fd.get("nama"),
      });
      setPesan({ ok: r.ok, text: r.message });
      if (r.ok) {
        form.reset();
        router.refresh();
      }
    });
  }

  return (
    <div className="card-soft p-6">
      <button type="button" onClick={() => setOpen((o) => !o)} className="btn-ghost gap-2" aria-expanded={open}>
        <MapPin className="h-4 w-4" />
        Tambah Wilayah (Provinsi / Kab-Kota / Kecamatan)
      </button>
      {open && (
        <form onSubmit={onSubmit} className="mt-6 grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-navy-700">Tingkat</label>
            <select value={level} onChange={(e) => setLevel(e.target.value as Level)} className="input-soft">
              <option value="provinsi">Provinsi</option>
              <option value="kabupaten">Kabupaten/Kota</option>
              <option value="kecamatan">Kecamatan</option>
            </select>
          </div>
          {level !== "provinsi" && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-navy-700">
                {level === "kabupaten" ? "Provinsi" : "Kabupaten/Kota"}
              </label>
              <select name="parentId" required className="input-soft" defaultValue="">
                <option value="" disabled>Pilih</option>
                {induk.map((o) => (
                  <option key={o.id} value={o.id}>{o.nama}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-navy-700">
              Kode Kemendagri ({level === "provinsi" ? "2" : level === "kabupaten" ? "4" : "6"} digit)
            </label>
            <input name="kode" required inputMode="numeric" className="input-soft tabular-nums" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-navy-700">Nama</label>
            <input name="nama" required minLength={3} className="input-soft" />
          </div>
          <div className="md:col-span-2">
            <button type="submit" disabled={pending} className="btn-primary gap-2">
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              Simpan
            </button>
          </div>
        </form>
      )}
      {pesan && (
        <p role="status" className={`mt-4 rounded-xl px-4 py-3 text-sm ${pesan.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
          {pesan.text}
        </p>
      )}
    </div>
  );
}
