"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Power } from "lucide-react";
import { resetSandi, ubahStatus } from "@/app/superadmin/pengguna/actions";

export function AksiPengguna({
  tenantId,
  penggunaId,
  aktif,
}: {
  tenantId: string;
  penggunaId: string;
  aktif: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [pesan, setPesan] = useState<string | null>(null);
  const ref = { tenantId, penggunaId };

  function jalankan(fn: () => Promise<{ ok: boolean; message: string }>) {
    setPesan(null);
    start(async () => {
      const r = await fn();
      setPesan(r.message);
      if (r.ok) router.refresh();
    });
  }

  function onReset() {
    const baru = window.prompt("Kata sandi baru (minimal 8 karakter):");
    if (baru === null) return;
    jalankan(() => resetSandi(ref, baru));
  }

  function onStatus() {
    const teks = aktif ? "Nonaktifkan pengguna ini?" : "Aktifkan pengguna ini?";
    if (!window.confirm(teks)) return;
    jalankan(() => ubahStatus(ref, !aktif));
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <button type="button" onClick={onReset} disabled={pending} className="btn-ghost gap-1.5 px-3 py-1.5 text-xs">
          <KeyRound className="h-3.5 w-3.5" />
          Reset sandi
        </button>
        <button type="button" onClick={onStatus} disabled={pending} className="btn-ghost gap-1.5 px-3 py-1.5 text-xs">
          <Power className="h-3.5 w-3.5" />
          {aktif ? "Nonaktifkan" : "Aktifkan"}
        </button>
      </div>
      {pesan && <p className="max-w-[260px] text-right text-xs text-slate-500">{pesan}</p>}
    </div>
  );
}
