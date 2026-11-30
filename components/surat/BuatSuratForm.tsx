"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, Loader2, Search } from "lucide-react";
import { createSurat } from "@/app/surat/actions";

type Jenis = { id: string; nama: string; kodeKlasifikasi: string };
type Pemohon = { id: string; namaLengkap: string; nikMasked: string };
type Metode = "MANUAL_BASAH" | "INTERNAL_QR" | "PSRE_CERTIFIED";

const METODE: { v: Metode; label: string }[] = [
  { v: "MANUAL_BASAH", label: "Tanda tangan basah + QR" },
  { v: "INTERNAL_QR", label: "Tanda tangan digital internal (QR hash)" },
  { v: "PSRE_CERTIFIED", label: "Tanda tangan elektronik tersertifikasi (PSrE)" },
];

const LANGKAH = ["Jenis Surat", "Pemohon", "Keperluan", "Konfirmasi"];

export function BuatSuratForm({ jenis, pemohon }: { jenis: Jenis[]; pemohon: Pemohon[] }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [jenisId, setJenisId] = useState("");
  const [pendudukId, setPendudukId] = useState("");
  const [cari, setCari] = useState("");
  const [keperluan, setKeperluan] = useState("");
  const [metode, setMetode] = useState<Metode>("MANUAL_BASAH");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const hasilCari = useMemo(() => {
    const q = cari.trim().toLowerCase();
    const daftar = q
      ? pemohon.filter((p) => p.namaLengkap.toLowerCase().includes(q) || p.nikMasked.includes(q))
      : pemohon;
    return daftar.slice(0, 50);
  }, [cari, pemohon]);

  const jenisTerpilih = jenis.find((j) => j.id === jenisId);
  const pemohonTerpilih = pemohon.find((p) => p.id === pendudukId);

  const bisaLanjut = [!!jenisId, !!pendudukId, keperluan.trim().length > 0, true][step];

  function kirim() {
    setError("");
    start(async () => {
      try {
        const r = await createSurat({
          jenisSuratId: jenisId,
          pendudukId,
          keperluan: keperluan.trim(),
          metodeTtd: metode,
          dataTambahan: {},
        });
        router.push(`/surat/${r.data.id}`);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Gagal membuat surat.");
      }
    });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <ol className="card-soft flex items-center gap-2 p-4">
        {LANGKAH.map((l, i) => (
          <li key={l} className="flex flex-1 items-center gap-2">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                i < step
                  ? "bg-emerald-500 text-white"
                  : i === step
                  ? "bg-brand-500 text-white"
                  : "bg-canvas text-slate-400"
              }`}
            >
              {i < step ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            <span className={`hidden text-xs font-semibold sm:inline ${i <= step ? "text-navy" : "text-slate-400"}`}>
              {l}
            </span>
            {i < LANGKAH.length - 1 && <span className={`h-0.5 flex-1 ${i < step ? "bg-emerald-500" : "bg-navy-100"}`} />}
          </li>
        ))}
      </ol>

      <div className="card-soft p-6">
        {step === 0 && (
          <div>
            <h2 className="mb-4 text-lg font-bold text-navy">Pilih jenis surat</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {jenis.map((j) => (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => setJenisId(j.id)}
                  className={`rounded-xl border p-4 text-left transition ${
                    jenisId === j.id
                      ? "border-brand-500 bg-brand-50"
                      : "border-navy-100 hover:border-brand-200 hover:bg-canvas"
                  }`}
                >
                  <p className="text-sm font-semibold text-navy">{j.nama}</p>
                  <p className="mt-0.5 text-xs text-slate-500">Kode {j.kodeKlasifikasi}</p>
                </button>
              ))}
              {jenis.length === 0 && (
                <p className="text-sm text-slate-500">Belum ada jenis surat untuk nagari ini.</p>
              )}
            </div>
          </div>
        )}

        {step === 1 && (
          <div>
            <h2 className="mb-4 text-lg font-bold text-navy">Cari pemohon</h2>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={cari}
                onChange={(e) => setCari(e.target.value)}
                placeholder="Ketik nama atau NIK (masked)"
                className="input-soft pl-10"
                aria-label="Cari pemohon"
              />
            </div>
            <ul className="mt-3 max-h-72 divide-y divide-navy-100 overflow-y-auto rounded-xl border border-navy-100">
              {hasilCari.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setPendudukId(p.id)}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm transition ${
                      pendudukId === p.id ? "bg-brand-50" : "hover:bg-canvas"
                    }`}
                  >
                    <span className="font-semibold text-navy">{p.namaLengkap}</span>
                    <span className="font-mono text-xs text-slate-500">{p.nikMasked}</span>
                  </button>
                </li>
              ))}
              {hasilCari.length === 0 && (
                <li className="px-4 py-6 text-center text-sm text-slate-500">Tidak ada penduduk yang cocok.</li>
              )}
            </ul>
            <p className="mt-2 text-xs text-slate-500">Menampilkan maksimal 50 hasil dari 300 penduduk pertama.</p>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-navy">Keperluan dan tanda tangan</h2>
            <div>
              <label htmlFor="keperluan" className="mb-1.5 block text-sm font-medium text-navy-700">Keperluan surat</label>
              <input
                id="keperluan"
                value={keperluan}
                onChange={(e) => setKeperluan(e.target.value)}
                placeholder="Contoh: Persyaratan administrasi beasiswa"
                className="input-soft"
              />
            </div>
            <div>
              <label htmlFor="metode" className="mb-1.5 block text-sm font-medium text-navy-700">Metode tanda tangan</label>
              <select id="metode" value={metode} onChange={(e) => setMetode(e.target.value as Metode)} className="input-soft">
                {METODE.map((m) => (
                  <option key={m.v} value={m.v}>{m.label}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h2 className="mb-4 text-lg font-bold text-navy">Periksa kembali</h2>
            <dl className="divide-y divide-navy-100 rounded-xl border border-navy-100 px-4 text-sm">
              <Baris k="Jenis surat" v={jenisTerpilih?.nama ?? "-"} />
              <Baris k="Pemohon" v={pemohonTerpilih ? `${pemohonTerpilih.namaLengkap} (${pemohonTerpilih.nikMasked})` : "-"} />
              <Baris k="Keperluan" v={keperluan || "-"} />
              <Baris k="Tanda tangan" v={METODE.find((m) => m.v === metode)?.label ?? metode} />
            </dl>
            <p className="mt-3 text-xs text-slate-500">
              Surat dibuat sebagai draft. Setelah itu ajukan untuk diperiksa dari halaman detail.
            </p>
            {error && (
              <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            )}
          </div>
        )}

        <div className="mt-6 flex justify-between">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0 || pending}
            className="btn-ghost gap-1 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Kembali
          </button>
          {step < 3 ? (
            <button type="button" onClick={() => setStep((s) => s + 1)} disabled={!bisaLanjut} className="btn-primary gap-1 disabled:opacity-50">
              Lanjut <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button type="button" onClick={kirim} disabled={pending} className="btn-primary gap-2">
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              Buat Surat
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Baris({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 py-3">
      <dt className="text-slate-500">{k}</dt>
      <dd className="text-right font-medium text-navy">{v}</dd>
    </div>
  );
}
