"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { ubahNamaSendiri } from "@/app/kependudukan/profil/actions";

type Pesan = { ok: boolean; text: string } | null;

function Notif({ p }: { p: Pesan }) {
  if (!p) return null;
  return (
    <p
      role="status"
      className={`mt-4 rounded-xl px-4 py-3 text-sm ${p.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}
    >
      {p.text}
    </p>
  );
}

export function FormNama({ nama }: { nama: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [pesan, setPesan] = useState<Pesan>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = String(new FormData(e.currentTarget).get("nama") ?? "");
    setPesan(null);
    start(async () => {
      const r = await ubahNamaSendiri(v);
      setPesan({ ok: r.ok, text: r.message });
      if (r.ok) router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit}>
      <label htmlFor="nama" className="mb-1.5 block text-sm font-medium text-navy-700">Nama lengkap</label>
      <input id="nama" name="nama" defaultValue={nama} required minLength={2} className="input-soft" />
      <button type="submit" disabled={pending} className="btn-primary mt-4 gap-2">
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        Simpan
      </button>
      <Notif p={pesan} />
    </form>
  );
}

export function FormSandi() {
  const [pending, start] = useTransition();
  const [pesan, setPesan] = useState<Pesan>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const lama = String(fd.get("lama") ?? "");
    const baru = String(fd.get("baru") ?? "");
    const ulang = String(fd.get("ulang") ?? "");
    setPesan(null);
    if (baru.length < 8) return setPesan({ ok: false, text: "Kata sandi baru minimal 8 karakter." });
    if (baru !== ulang) return setPesan({ ok: false, text: "Konfirmasi kata sandi tidak sama." });
    start(async () => {
      const r = await authClient.changePassword({
        currentPassword: lama,
        newPassword: baru,
        revokeOtherSessions: true,
      });
      if (r.error) {
        setPesan({ ok: false, text: r.error.message || "Gagal mengganti kata sandi." });
      } else {
        setPesan({ ok: true, text: "Kata sandi diganti. Perangkat lain dikeluarkan." });
        form.reset();
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor="lama" className="mb-1.5 block text-sm font-medium text-navy-700">Kata sandi saat ini</label>
        <input id="lama" name="lama" type="password" required autoComplete="current-password" className="input-soft" />
      </div>
      <div>
        <label htmlFor="baru" className="mb-1.5 block text-sm font-medium text-navy-700">Kata sandi baru</label>
        <input id="baru" name="baru" type="password" required minLength={8} autoComplete="new-password" className="input-soft" />
      </div>
      <div>
        <label htmlFor="ulang" className="mb-1.5 block text-sm font-medium text-navy-700">Ulangi kata sandi baru</label>
        <input id="ulang" name="ulang" type="password" required minLength={8} autoComplete="new-password" className="input-soft" />
      </div>
      <button type="submit" disabled={pending} className="btn-primary gap-2">
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        Ganti Kata Sandi
      </button>
      <Notif p={pesan} />
    </form>
  );
}
