"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send, CheckCheck, PenLine, XCircle, Undo2, Printer, Loader2 } from "lucide-react";
import { ajukanSurat, periksaSurat, tolakSurat, revisiSurat } from "@/app/surat/workflow";
import { approveSurat } from "@/app/surat/actions";

type Props = {
  id: string;
  status: string;
  metodeTtd: "MANUAL_BASAH" | "INTERNAL_QR" | "PSRE_CERTIFIED";
  bolehBuat: boolean;
  bolehTerbit: boolean;
};

export function SuratAksi({ id, status, metodeTtd, bolehBuat, bolehTerbit }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [pesan, setPesan] = useState<{ ok: boolean; text: string } | null>(null);

  function jalankan(fn: () => Promise<{ ok?: boolean; success?: boolean; message?: string }>) {
    setPesan(null);
    start(async () => {
      try {
        const r = await fn();
        const ok = r.ok ?? r.success ?? false;
        setPesan({ ok, text: r.message ?? (ok ? "Berhasil." : "Gagal.") });
        if (ok) router.refresh();
      } catch (e) {
        setPesan({ ok: false, text: e instanceof Error ? e.message : "Terjadi kesalahan." });
      }
    });
  }

  function onTolak() {
    const alasan = window.prompt("Alasan penolakan:");
    if (alasan === null) return;
    jalankan(() => tolakSurat(id, alasan));
  }

  function onSetujui() {
    if (!window.confirm("Setujui dan terbitkan surat ini? Data pemohon akan dikunci.")) return;
    jalankan(() => approveSurat({ id, metodeTtd }));
  }

  const tombol: React.ReactNode[] = [];
  if (status === "DRAFT" && bolehBuat)
    tombol.push(
      <Btn key="ajukan" primary onClick={() => jalankan(() => ajukanSurat(id))} icon={Send}>
        Ajukan untuk Diperiksa
      </Btn>
    );
  if (status === "MENUNGGU_PERIKSA" && bolehTerbit)
    tombol.push(
      <Btn key="periksa" primary onClick={() => jalankan(() => periksaSurat(id))} icon={CheckCheck}>
        Tandai Sudah Diperiksa
      </Btn>
    );
  if (status === "MENUNGGU_TTD" && bolehTerbit)
    tombol.push(
      <Btn key="setuju" primary onClick={onSetujui} icon={PenLine}>
        Setujui &amp; Terbitkan
      </Btn>
    );
  if ((status === "MENUNGGU_PERIKSA" || status === "MENUNGGU_TTD") && bolehTerbit)
    tombol.push(
      <Btn key="tolak" onClick={onTolak} icon={XCircle}>
        Tolak
      </Btn>
    );
  if (status === "DITOLAK" && bolehBuat)
    tombol.push(
      <Btn key="revisi" onClick={() => jalankan(() => revisiSurat(id))} icon={Undo2}>
        Kembalikan ke Draft
      </Btn>
    );
  if (status === "SELESAI")
    tombol.push(
      <Btn key="pdf" onClick={() => window.open(`/api/surat/${id}/pdf`, "_blank", "noopener")} icon={Printer}>
        Unduh / Cetak PDF
      </Btn>
    );

  function Btn({
    children,
    onClick,
    icon: Icon,
    primary,
  }: {
    children: React.ReactNode;
    onClick: () => void;
    icon: React.ComponentType<{ className?: string }>;
    primary?: boolean;
  }) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className={`${primary ? "btn-primary" : "btn-ghost"} gap-2`}
      >
        {pending && primary ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
        {children}
      </button>
    );
  }

  if (tombol.length === 0 && !pesan) return null;

  return (
    <div className="space-y-3 print:hidden">
      <div className="flex flex-wrap gap-2">{tombol}</div>
      {pesan && (
        <p
          role="status"
          className={`rounded-xl px-4 py-3 text-sm ${pesan.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}
        >
          {pesan.text}
        </p>
      )}
    </div>
  );
}
