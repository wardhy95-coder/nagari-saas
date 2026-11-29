import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Check,
  FileText,
  Smartphone,
  Shield,
  Lock,
  Users,
} from "lucide-react";

const features = [
  {
    icon: Building2,
    title: "Isolasi Nagari",
    text: "Setiap nagari memiliki data sendiri, tidak bercampur.",
    tone: "bg-brand-50 text-brand-500",
  },
  {
    icon: Smartphone,
    title: "Ringan di HP",
    text: "Antarmuka ramah layar kecil untuk operator desa.",
    tone: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: Lock,
    title: "Terenkripsi",
    text: "NIK terenkripsi AES-256-GCM, hanya tampil masked secara default.",
    tone: "bg-amber-50 text-amber-600",
  },
];

const security = [
  {
    icon: Shield,
    title: "Isolasi Antar Nagari",
    text: "Isolasi data tingkat database dengan RLS, memastikan setiap nagari hanya melihat data miliknya sendiri.",
    tone: "bg-brand-50 text-brand-500",
  },
  {
    icon: Lock,
    title: "Enkripsi AES-256",
    text: "Enkripsi NIK menggunakan AES-256-GCM, hanya tampil masked secara default untuk privasi maksimal.",
    tone: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: Users,
    title: "Audit Log Append-Only",
    text: "Pencatatan seluruh aktivitas ke dalam audit log sesuai UU PDP untuk transparansi dan kepatuhan.",
    tone: "bg-amber-50 text-amber-600",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-canvas">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-navy-100 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white shadow-soft">
              <Building2 className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-navy">Nagari SaaS</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/verify"
              className="btn-ghost hidden gap-2 sm:inline-flex"
            >
              <FileText className="h-4 w-4" />
              Verifikasi Surat
            </Link>
            <Link href="/login" className="btn-primary">
              Masuk Pengawas
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="px-4 py-16 sm:px-6 md:py-24 lg:px-8">
          <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                <Check className="h-3.5 w-3.5" />
                Siap Digunakan di Desa &amp; Nagari
              </div>
              <h1 className="text-4xl font-bold leading-tight text-navy sm:text-5xl lg:text-6xl">
                Digitalisasi Pemerintahan
                <br />
                <span className="text-brand-500">Desa &amp; Nagari</span>
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Sistem Informasi Desa multi-nagari dengan isolasi data tingkat
                database, enkripsi NIK (AES-256-GCM), dan audit log
                append-only sesuai UU PDP.
              </p>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Link href="/login" className="btn-primary gap-2 px-6 py-3">
                  <ArrowRight className="h-4 w-4" />
                  Masuk sebagai Warga
                </Link>
                <Link href="/verify" className="btn-ghost gap-2 px-6 py-3">
                  <FileText className="h-4 w-4" />
                  Verifikasi Surat (QR)
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 pt-6 sm:grid-cols-3">
                {features.map((f) => (
                  <div
                    key={f.title}
                    className="card-soft p-4 transition hover:shadow-soft-lg"
                  >
                    <div
                      className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${f.tone}`}
                    >
                      <f.icon className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-semibold text-navy">{f.title}</p>
                    <p className="mt-1 text-xs text-slate-500">{f.text}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Pilih nagari */}
            <div className="card-soft p-6 md:p-8">
              <div className="mb-2 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                  <Building2 className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-bold text-navy">Pilih Nagari Aktif</h2>
              </div>
              <p className="mb-6 text-sm text-slate-500">
                Akses data melalui subdomain desa/nagari Anda.
              </p>

              <div className="space-y-3">
                <Link
                  href="http://nagari-ujicoba.localhost:3000/kependudukan"
                  className="group flex items-center justify-between rounded-xl border border-navy-100 bg-canvas px-4 py-3 text-left transition hover:border-brand-200 hover:bg-brand-50"
                >
                  <div>
                    <p className="font-semibold tabular-nums text-navy transition group-hover:text-brand-600">
                      nagari-ujicoba
                    </p>
                    <p className="text-xs text-slate-500">Desa Uji Coba • Slug aktif</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:text-brand-500" />
                </Link>
                <div className="flex items-center justify-between rounded-xl border border-dashed border-navy-200 px-4 py-3 opacity-60">
                  <div>
                    <p className="font-medium tabular-nums text-slate-400">sungai-pua.desa.id</p>
                    <p className="text-xs text-slate-400">Contoh produksi</p>
                  </div>
                  <span className="text-xs text-slate-400">Tidak tersedia</span>
                </div>
              </div>

              <div className="mt-8 border-t border-navy-100 pt-6">
                <h3 className="mb-3 text-sm font-semibold text-slate-700">Tautan Penting</h3>
                <ul className="space-y-2">
                  <li>
                    <Link
                      href="/login"
                      className="flex items-center gap-2 text-sm font-medium text-brand-500 hover:text-brand-600 hover:underline"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                      Masuk sebagai Warga
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/verify"
                      className="flex items-center gap-2 text-sm font-medium text-brand-500 hover:text-brand-600 hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Verifikasi Keaslian Surat (QR)
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Keamanan */}
        <section className="border-t border-navy-100 bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-12 text-center">
              <h2 className="mb-4 text-3xl font-bold text-navy">Keamanan Terjamin</h2>
              <p className="mx-auto max-w-2xl text-slate-600">
                Didesain sesuai standar keamanan pemerintahan dengan perlindungan
                data yang komprehensif.
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {security.map((s) => (
                <div key={s.title} className="card-soft p-6 text-center">
                  <div
                    className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${s.tone}`}
                  >
                    <s.icon className="h-6 w-6" />
                  </div>
                  <h3 className="mb-2 font-semibold text-navy">{s.title}</h3>
                  <p className="text-sm text-slate-600">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-navy-100 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <p className="text-sm text-slate-500">
            &copy; {new Date().getFullYear()} Nagari SaaS. Sistem Informasi Desa &amp; Nagari.
          </p>
          <div className="flex items-center gap-6">
            <Link href="/login" className="text-sm text-slate-600 transition hover:text-brand-500">
              Masuk Pengawas
            </Link>
            <Link href="/verify" className="text-sm text-slate-600 transition hover:text-brand-500">
              Verifikasi Surat
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}