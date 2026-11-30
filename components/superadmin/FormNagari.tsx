"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2 } from "lucide-react";
import { buatNagari } from "@/app/superadmin/nagari/actions";
import { PilihWilayah } from "@/components/superadmin/PilihWilayah";
import type { WilayahMaster } from "@/lib/superadmin-data";

export function FormNagari({ master }: { master: WilayahMaster }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [pesan, setPesan] = useState<{ ok: boolean; text: string } | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setPesan(null);
    start(async () => {
      const r = await buatNagari({
        nama: fd.get("nama"),
        jenisEntitas: fd.get("jenisEntitas"),
        kodeKemendagri: fd.get("kodeKemendagri"),
        slug: fd.get("slug"),
        kecamatanId: fd.get("kecamatanId"),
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
      <button type="button" onClick={() => setOpen((o) => !o)} className="btn-primary gap-2" aria-expanded={open}>
        <Plus className="h-4 w-4" />
        Tambah Nagari
      </button>

      {open && (
        <form onSubmit={onSubmit} className="mt-6 grid gap-4 md:grid-cols-2">
          <Field label="Nama" htmlFor="nama">
            <input id="nama" name="nama" required minLength={3} className="input-soft" placeholder="Nagari Sungai Pua" />
          </Field>
          <Field label="Jenis" htmlFor="jenisEntitas">
            <select id="jenisEntitas" name="jenisEntitas" className="input-soft" defaultValue="NAGARI">
              <option value="NAGARI">Nagari</option>
              <option value="DESA">Desa</option>
              <option value="KELURAHAN">Kelurahan</option>
              <option value="KAMPUNG">Kampung</option>
            </select>
          </Field>
          <Field label="Kode Kemendagri (10 digit)" htmlFor="kodeKemendagri">
            <input
              id="kodeKemendagri"
              name="kodeKemendagri"
              required
              inputMode="numeric"
              pattern="\d{10}"
              maxLength={10}
              className="input-soft tabular-nums"
            />
          </Field>
          <Field label="Slug subdomain" htmlFor="slug">
            <input
              id="slug"
              name="slug"
              required
              minLength={3}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              className="input-soft"
              placeholder="sungai-pua"
            />
          </Field>
          <PilihWilayah master={master} />
          <div className="md:col-span-2">
            <button type="submit" disabled={pending} className="btn-primary gap-2">
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              Simpan
            </button>
          </div>
        </form>
      )}

      {pesan && (
        <p
          role="status"
          className={`mt-4 rounded-xl px-4 py-3 text-sm ${
            pesan.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
          }`}
        >
          {pesan.text}
        </p>
      )}
    </div>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-navy-700">
        {label}
      </label>
      {children}
    </div>
  );
}
