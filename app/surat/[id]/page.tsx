import Link from "next/link";
import { headers } from "next/headers";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileEdit,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { getSuratById } from "../actions";
import { getCurrentSession } from "@/lib/auth-session";
import { hasPermission, PERMISSION, type Peran } from "@/lib/rbac";
import { SuratAksi } from "@/components/surat/SuratAksi";

export const dynamic = "force-dynamic";

const STATUS: Record<string, { label: string; cls: string; icon: LucideIcon }> = {
  DRAFT: { label: "Draft", cls: "bg-navy-100 text-navy-700", icon: FileEdit },
  MENUNGGU_PERIKSA: { label: "Menunggu Periksa", cls: "bg-brand-50 text-brand-600", icon: Clock },
  MENUNGGU_TTD: { label: "Menunggu TTD", cls: "bg-amber-50 text-amber-700", icon: Clock },
  SELESAI: { label: "Selesai", cls: "bg-emerald-50 text-emerald-700", icon: CheckCircle2 },
  DITOLAK: { label: "Ditolak", cls: "bg-red-50 text-red-700", icon: XCircle },
};

const LANGKAH = [
  { kode: "DRAFT", label: "Draft" },
  { kode: "MENUNGGU_PERIKSA", label: "Diperiksa" },
  { kode: "MENUNGGU_TTD", label: "Tanda tangan" },
  { kode: "SELESAI", label: "Selesai" },
];

function Baris({ k, v, mono }: { k: string; v: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex gap-4 py-2.5 text-sm">
      <dt className="w-32 shrink-0 text-slate-500">{k}</dt>
      <dd className={`min-w-0 flex-1 break-words text-navy ${mono ? "font-mono text-xs" : ""}`}>{v}</dd>
    </div>
  );
}

export default async function SuratDetailPage({ params }: { params: { id: string } }) {
  const headerStore = await headers();
  const tenantId = headerStore.get("x-tenant-id");

  if (!tenantId) {
    return (
      <div className="card-soft p-8 text-slate-600">
        <h2 className="text-lg font-bold text-navy">Nagari tidak terdeteksi</h2>
      </div>
    );
  }

  const surat = await getSuratById(tenantId, params.id);
  if (!surat) {
    return (
      <div className="card-soft p-8 text-slate-600">
        <h2 className="text-lg font-bold text-navy">Surat tidak ditemukan</h2>
        <Link href="/surat" className="mt-3 inline-block text-sm font-semibold text-brand-500">Kembali ke daftar</Link>
      </div>
    );
  }

  const session = await getCurrentSession();
  const role = (session?.user as { role?: string } | undefined)?.role as Peran | undefined;
  const bolehBuat = hasPermission(role, PERMISSION.SURAT_CREATE);
  const bolehTerbit = hasPermission(role, PERMISSION.SURAT_PUBLISH);

  const st = STATUS[surat.status] ?? STATUS.DRAFT;
  const idx = LANGKAH.findIndex((l) => l.kode === surat.status);
  const alasan = (surat.dataTambahan as Record<string, unknown> | null)?.alasanPenolakan as string | undefined;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/surat" className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-500 print:hidden">
            <ArrowLeft className="h-4 w-4" /> Daftar surat
          </Link>
          <h1 className="text-2xl font-bold text-navy">{surat.jenisSurat?.nama ?? "Surat"}</h1>
          <p className="mt-1 font-mono text-sm tabular-nums text-slate-500">{surat.nomorSurat}</p>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${st.cls}`}>
          <st.icon className="h-3.5 w-3.5" />
          {st.label}
        </span>
      </div>

      {surat.status !== "DITOLAK" && (
        <ol className="card-soft flex items-center gap-2 p-4 print:hidden">
          {LANGKAH.map((l, i) => (
            <li key={l.kode} className="flex flex-1 items-center gap-2">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  i <= idx ? "bg-brand-500 text-white" : "bg-canvas text-slate-400"
                }`}
              >
                {i + 1}
              </span>
              <span className={`text-xs font-semibold ${i <= idx ? "text-navy" : "text-slate-400"}`}>{l.label}</span>
              {i < LANGKAH.length - 1 && <span className={`h-0.5 flex-1 ${i < idx ? "bg-brand-500" : "bg-navy-100"}`} />}
            </li>
          ))}
        </ol>
      )}

      {surat.status === "DITOLAK" && alasan && (
        <div className="rounded-card border border-red-100 bg-red-50 p-5 text-sm text-red-700">
          <p className="font-semibold">Alasan penolakan</p>
          <p className="mt-1">{alasan}</p>
        </div>
      )}

      <SuratAksi
        id={surat.id}
        status={surat.status}
        metodeTtd={surat.metodeTtd}
        bolehBuat={bolehBuat}
        bolehTerbit={bolehTerbit}
      />

      <div className="grid gap-5 md:grid-cols-2">
        <section className="card-soft p-6">
          <h2 className="mb-2 text-lg font-bold text-navy">Informasi Surat</h2>
          <dl className="divide-y divide-navy-100">
            <Baris k="Tanggal" v={surat.tanggalSurat} />
            <Baris k="Keperluan" v={surat.keperluan || "-"} />
            <Baris k="Metode TTD" v={surat.metodeTtd} />
            <Baris k="QR Token" v={surat.qrToken} mono />
            {surat.documentHash && <Baris k="Document Hash" v={surat.documentHash} mono />}
          </dl>
        </section>

        <section className="card-soft p-6">
          <h2 className="mb-2 text-lg font-bold text-navy">Data Pemohon</h2>
          <dl className="divide-y divide-navy-100">
            <Baris k="Nama" v={surat.penduduk?.namaLengkap || "-"} />
            <Baris k="NIK" v={surat.penduduk?.nikMasked || "-"} mono />
          </dl>
        </section>
      </div>
    </div>
  );
}
