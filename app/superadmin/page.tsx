import Link from "next/link";
import { getLocalSuperadminConfig } from "@/lib/superadmin-mode";
import {
  ShieldAlert,
  Building2,
  Globe,
  Lock,
  Monitor,
  ArrowRight,
} from "lucide-react";

const config = getLocalSuperadminConfig();
const isLocal = config.enabled;

const quickLinks = [
  { href: "/", label: "Kembali ke Beranda", icon: Building2, tone: "bg-brand-50 text-brand-500" },
  { href: "/login", label: "Halaman Login", icon: Globe, tone: "bg-emerald-50 text-emerald-600" },
  { href: "/verify", label: "Verifikasi Surat (QR)", icon: Monitor, tone: "bg-amber-50 text-amber-600" },
];

export default function SuperadminPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-navy-100 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white shadow-soft">
              <Building2 className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-navy">Nagari SaaS</span>
          </div>
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${
              isLocal
                ? "border-amber-200 bg-amber-50 text-amber-700"
                : "border-navy-200 bg-canvas text-slate-600"
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${isLocal ? "bg-amber-500" : "bg-slate-400"}`} />
            Superadmin
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
        <div>
          <h1 className="text-3xl font-bold tabular-nums text-navy">Superadmin Lokal</h1>
          <p className="mt-2 max-w-3xl text-slate-600">
            Panel pengelolaan platform Nagari SaaS. Hingga sini hanya antarmuka;
            guard keamanan (isLocalSuperadminMode) tetap di backend.
          </p>
        </div>

        {/* Status */}
        <div
          className={`card-soft flex items-start gap-4 p-6 ${
            isLocal ? "border-amber-200 bg-amber-50/60" : ""
          }`}
        >
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isLocal ? "bg-amber-500 text-white" : "bg-navy-100 text-slate-600"
            }`}
          >
            {isLocal ? <ShieldAlert className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
          </div>
          <div>
            <h2 className="text-lg font-bold text-navy">
              {isLocal ? "Aktif (Development)" : "Nonaktif (Production)"}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Mode superadmin lokal {isLocal ? "diizinkan" : "dikunci"} di lingkungan ini.{" "}
              {isLocal
                ? "Hanya untuk pengembangan dan uji coba UU PDP."
                : "Aktifkan hanya di staging/darurat dengan ENABLE_LOCAL_SUPERADMIN=true."}
            </p>
          </div>
        </div>

        {/* Konfigurasi */}
        <div className="card-soft p-6">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-600">
            Konfigurasi
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-navy-100 bg-canvas p-4">
              <p className="text-xs uppercase text-slate-500">Produksi</p>
              <p className="mt-1 font-mono text-sm tabular-nums text-navy">
                {config.production ? "Ya" : "Tidak"}
              </p>
            </div>
            <div className="rounded-xl border border-navy-100 bg-canvas p-4">
              <p className="text-xs uppercase text-slate-500">Flag Eksplisit</p>
              <p className="mt-1 font-mono text-sm tabular-nums text-navy">
                {config.explicitFlag ? "Ya" : "Tidak"}
              </p>
            </div>
            <div className="rounded-xl border border-navy-100 bg-canvas p-4">
              <p className="text-xs uppercase text-slate-500">Aktif</p>
              <p
                className={`mt-1 font-mono text-sm font-bold tabular-nums ${
                  isLocal ? "text-emerald-600" : "text-red-600"
                }`}
              >
                {isLocal ? "Ya" : "Tidak"}
              </p>
            </div>
          </div>
        </div>

        {/* Tautan cepat */}
        <div className="card-soft p-6">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-600">
            Tautan Cepat
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {quickLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="group flex items-center gap-3 rounded-xl border border-navy-100 px-4 py-3 transition hover:border-brand-200 hover:bg-brand-50/50"
              >
                <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${l.tone}`}>
                  <l.icon className="h-4 w-4" />
                </span>
                <span className="flex-1 text-sm font-medium text-navy">{l.label}</span>
                <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:text-brand-500" />
              </Link>
            ))}
          </div>
        </div>

        {/* Peringatan */}
        <div className="rounded-card bg-navy-900 p-6 text-slate-300">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white">
            Peringatan Keamanan
          </h3>
          <ul className="list-inside list-disc space-y-1 text-sm">
            <li>Jangan ubah skema database, withTenant(), kebijakan RLS, atau kriptografi NIK.</li>
            <li>Mode superadmin lokal hanya untuk pengembangan, tidak untuk produksi.</li>
            <li>Semua aksi sensitif dicatat dalam log_aktivitas (append-only).</li>
          </ul>
        </div>
      </main>
    </div>
  );
}