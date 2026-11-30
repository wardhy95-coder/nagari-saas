"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, MapPin, Loader2, Pencil } from "lucide-react";
import {
  tambahSubWilayah,
  tambahRw,
  tambahRt,
  hapusWilayah,
  ubahWilayah,
  type ActionResult,
} from "@/app/kependudukan/wilayah/actions";

export type WilayahTree = {
  id: string;
  nama: string;
  jenis: string;
  rw: { id: string; nomorRw: string; rt: { id: string; nomorRt: string }[] }[];
}[];

export function WilayahManager({ tree, bolehHapus }: { tree: WilayahTree; bolehHapus: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [pesan, setPesan] = useState<{ ok: boolean; text: string } | null>(null);

  function jalankan(fn: () => Promise<ActionResult>, onOk?: () => void) {
    setPesan(null);
    start(async () => {
      const r = await fn();
      setPesan({ ok: r.ok, text: r.message });
      if (r.ok) {
        onOk?.();
        router.refresh();
      }
    });
  }

  function hapus(jenis: "sub" | "rw" | "rt", id: string, label: string) {
    if (!window.confirm(`Hapus ${label}?`)) return;
    jalankan(() => hapusWilayah(jenis, id));
  }

  function ubah(jenis: "sub" | "rw" | "rt", id: string, label: string, sekarang: string) {
    const baru = window.prompt(`${label} baru:`, sekarang);
    if (baru === null || baru.trim() === sekarang) return;
    jalankan(() => ubahWilayah(jenis, id, baru));
  }

  function formSub(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    jalankan(() => tambahSubWilayah({ nama: fd.get("nama"), jenis: fd.get("jenis") }), () => form.reset());
  }

  return (
    <div className="space-y-6">
      <form onSubmit={formSub} className="card-soft grid gap-4 p-6 sm:grid-cols-[1fr_180px_auto]">
        <div>
          <label htmlFor="nama" className="mb-1.5 block text-sm font-medium text-navy-700">Nama wilayah</label>
          <input id="nama" name="nama" required minLength={2} className="input-soft" placeholder="Jorong Koto" />
        </div>
        <div>
          <label htmlFor="jenis" className="mb-1.5 block text-sm font-medium text-navy-700">Jenis</label>
          <select id="jenis" name="jenis" className="input-soft" defaultValue="JORONG">
            <option value="JORONG">Jorong</option>
            <option value="KORONG">Korong</option>
            <option value="DUSUN">Dusun</option>
          </select>
        </div>
        <div className="flex items-end">
          <button type="submit" disabled={pending} className="btn-primary w-full gap-2">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Tambah
          </button>
        </div>
      </form>

      {pesan && (
        <p
          role="status"
          className={`rounded-xl px-4 py-3 text-sm ${pesan.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}
        >
          {pesan.text}
        </p>
      )}

      {tree.length === 0 && (
        <div className="card-soft p-8 text-center text-sm text-slate-500">
          Belum ada wilayah. Tambahkan jorong/dusun pertama di atas.
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {tree.map((s) => (
          <section key={s.id} className="card-soft p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-bold text-navy">{s.nama}</h2>
                  <p className="text-xs text-slate-500">{s.jenis}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center">
              <button
                type="button"
                onClick={() => ubah("sub", s.id, "Nama wilayah", s.nama)}
                disabled={pending}
                className="rounded-lg p-2 text-slate-400 hover:bg-canvas hover:text-brand-500"
                aria-label={`Ubah ${s.nama}`}
              >
                <Pencil className="h-4 w-4" />
              </button>
              {bolehHapus && (
                <button
                  type="button"
                  onClick={() => hapus("sub", s.id, s.nama)}
                  disabled={pending}
                  className="rounded-lg p-2 text-slate-400 hover:bg-canvas hover:text-red-600"
                  aria-label={`Hapus ${s.nama}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              </div>
            </div>

            <div className="space-y-3">
              {s.rw.map((w) => (
                <div key={w.id} className="rounded-xl border border-navy-100 bg-canvas p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-semibold text-navy">RW {w.nomorRw}</span>
                    <span className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => ubah("rw", w.id, "Nomor RW", w.nomorRw)}
                      disabled={pending}
                      className="text-slate-400 hover:text-brand-500"
                      aria-label={`Ubah RW ${w.nomorRw}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {bolehHapus && (
                      <button
                        type="button"
                        onClick={() => hapus("rw", w.id, `RW ${w.nomorRw}`)}
                        disabled={pending}
                        className="text-slate-400 hover:text-red-600"
                        aria-label={`Hapus RW ${w.nomorRw}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {w.rt.map((t) => (
                      <span
                        key={t.id}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-navy-700 shadow-soft"
                      >
                        RT {t.nomorRt}
                        <button
                          type="button"
                          onClick={() => ubah("rt", t.id, "Nomor RT", t.nomorRt)}
                          disabled={pending}
                          className="text-slate-400 hover:text-brand-500"
                          aria-label={`Ubah RT ${t.nomorRt}`}
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        {bolehHapus && (
                          <button
                            type="button"
                            onClick={() => hapus("rt", t.id, `RT ${t.nomorRt}`)}
                            disabled={pending}
                            className="text-slate-400 hover:text-red-600"
                            aria-label={`Hapus RT ${t.nomorRt}`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                  <MiniForm
                    label="No. RT"
                    pending={pending}
                    onSubmit={(v, reset) => jalankan(() => tambahRt({ rwId: w.id, nomorRt: v }), reset)}
                  />
                </div>
              ))}
              <MiniForm
                label="No. RW"
                pending={pending}
                onSubmit={(v, reset) => jalankan(() => tambahRw({ subWilayahId: s.id, nomorRw: v }), reset)}
              />
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function MiniForm({
  label,
  pending,
  onSubmit,
}: {
  label: string;
  pending: boolean;
  onSubmit: (value: string, reset: () => void) => void;
}) {
  const [v, setV] = useState("");
  return (
    <form
      className="mt-2 flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!v.trim()) return;
        onSubmit(v, () => setV(""));
      }}
    >
      <input
        value={v}
        onChange={(e) => setV(e.target.value)}
        maxLength={10}
        placeholder={label}
        aria-label={label}
        className="input-soft h-9 flex-1 py-1 text-sm"
      />
      <button type="submit" disabled={pending} className="btn-ghost h-9 gap-1 px-3 text-xs">
        <Plus className="h-3.5 w-3.5" />
        Tambah
      </button>
    </form>
  );
}
