import Link from "next/link";
import { ArrowRight, Building, Check, FileText, Smartphone } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <section className="flex-1 flex items-center justify-center p-6 bg-slate-50">
        <div className="max-w-4xl w-full grid gap-8 md:grid-cols-12 p-4 md:p-0">
          {/* Left: Hero */}
          <div className="md:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold border border-emerald-200">
              <Check className="w-3 h-3" /> Siap Digunakan di Desa/Nagari
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-slate-900 leading-tight tabular-nums">
              Digitalisasi Pemerintahan<br />
              Desa &amp; Nagari
            </h1>
            <p className="text-slate-600 text-lg leading-relaxed">
              Sistem Informasi Desa multi-tenant dengan isolasi data tingkat database,<br />
              enkripsi NIK (AES-256-GCM), dan audit log append-only sesuai UU PDP.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                href="/login"
                className="flex items-center justify-center gap-2 px-6 py-3 bg-emerald-700 text-white rounded-xl font-medium hover:bg-emerald-800 transition shadow-lg"
              >
                <ArrowRight className="w-4 h-4" /> Masuk ke Tenant Aktif
              </Link>
              <Link
                href="/verify"
                className="flex items-center justify-center gap-2 px-6 py-3 border border-slate-200 rounded-xl font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                <FileText className="w-4 h-4" /> Verifikasi Surat (QR)
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-slate-200">
              <div className="p-4 bg-white rounded-xl border border-slate-200">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                  <Building className="w-5 h-5" />
                </div>
                <p className="mt-3 text-xs font-semibold text-slate-900">Isolasi Tenant</p>
                <p className="text-xs text-slate-500 mt-1">
                  Setiap nagari memiliki data sendiri, tidak bercampur.
                </p>
              </div>
              <div className="p-4 bg-white rounded-xl border border-slate-200">
                <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600">
                  <Smartphone className="w-5 h-5" />
                </div>
                <p className="mt-3 text-xs font-semibold text-slate-900">Ringan di HP</p>
                <p className="text-xs text-slate-500 mt-1">
                  Antarmuka ramah layar kecil untuk operator desa.
                </p>
              </div>
              <div className="p-4 bg-white rounded-xl border border-slate-200">
                <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-600">
                  <Check className="w-5 h-5" />
                </div>
                <p className="mt-3 text-xs font-semibold text-slate-900">Terenkripsi</p>
                <p className="text-xs text-slate-500 mt-1">
                  NIK terenkripsi AES-256-GCM, hanya tampil masked secara default.
                </p>
              </div>
            </div>
          </div>
          {/* Right: Tenant selection card */}
          <div className="md:col-span-6 flex flex-col">
            <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 md:p-8">
              <div className="flex items-center gap-2 mb-2">
                <Building className="w-5 h-5 text-emerald-600" />
                <h2 className="text-lg font-bold text-slate-900">Pilih Tenant Aktif</h2>
              </div>
              <p className="text-sm text-slate-500 mb-6">
                Akses data melalui subdomain desa/nagari Anda.
              </p>

              <div className="space-y-3">
                <Link
                  href="http://nagari-ujicoba.localhost:3000/kependudukan"
                  className="flex items-center justify-between px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-200 transition text-left"
                >
                  <div>
                    <p className="font-medium text-slate-900 tabular-nums">nagari-ujicoba</p>
                    <p className="text-xs text-slate-500">Desa Uji Coba • Slug aktif</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </Link>

                <div className="border border-slate-200 rounded-xl p-1">
                  <button className="w-full flex items-center justify-between px-4 py-3 text-left bg-white border-b border-slate-100 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed">
                    <div>
                      <p className="font-medium text-slate-400 tabular-nums">sungai-pua.desa.id</p>
                      <p className="text-xs text-slate-400">Contoh produksi</p>
                    </div>
                    <span className="text-xs text-slate-400">Tidak tersedia</span>
                  </button>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200">
                <h3 className="text-sm font-semibold text-slate-700 mb-3">Tautan Penting</h3>
                <ul className="space-y-2">
                  <li>
                    <Link
                      href="/login"
                      className="flex items-center gap-2 text-sm text-emerald-700 hover:underline font-medium"
                    >
                      <ArrowRight className="w-3 h-3" /> Masuk sebagai Pengguna Desa
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/verify"
                      className="flex items-center gap-2 text-sm text-emerald-700 hover:underline font-medium"
                    >
                      <FileText className="w-3 h-3" /> Verifikasi Keaslian Surat (QR)
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}