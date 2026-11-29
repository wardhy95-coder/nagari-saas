"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Loader2 } from "lucide-react";
import { buatPengguna } from "@/app/superadmin/pengguna/actions";

const PERAN = [
  { kode: "WALI_NAGARI", label: "Wali Nagari" },
  { kode: "SEKRETARIS", label: "Sekretaris" },
  { kode: "KAUR", label: "Kaur" },
  { kode: "KEPALA_JORONG", label: "Kepala Jorong" },
  { kode: "OPERATOR", label: "Operator" },
];

export function FormPengguna({ nagari }: { nagari: { id: string; nama: string }[] }) {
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
      const r = await buatPengguna({
        nama: fd.get("nama"),
        email: fd.get("email"),
        password: fd.get("password"),
        tenantId: fd.get("tenantId"),
        peran: fd.get("peran"),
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
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="btn-primary gap-2"
        aria-expanded={open}
      >
        <UserPlus className="h-4 w-4" />
        Tambah Pengguna
      </button>

      {open && (
        <form onSubmit={onSubmit} className="mt-6 grid gap-4 md:grid-cols-2">
          <Field label="Nama lengkap" htmlFor="nama">
            <input id="nama" name="nama" required minLength={2} className="input-soft" />
          </Field>
          <Field label="Email" htmlFor="email">
            <input id="email" name="email" type="email" required className="input-soft" />
          </Field>
          <Field label="Nagari" htmlFor="tenantId">
            <select id="tenantId" name="tenantId" required className="input-soft" defaultValue="">
              <option value="" disabled>Pilih nagari</option>
              {nagari.map((n) => (
                <option key={n.id} value={n.id}>{n.nama}</option>
              ))}
            </select>
          </Field>
          <Field label="Peran" htmlFor="peran">
            <select id="peran" name="peran" required className="input-soft" defaultValue="OPERATOR">
              {PERAN.map((p) => (
                <option key={p.kode} value={p.kode}>{p.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Kata sandi (min. 8 karakter)" htmlFor="password">
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="input-soft"
            />
          </Field>
          <div className="flex items-end">
            <button type="submit" disabled={pending} className="btn-primary w-full gap-2">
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
