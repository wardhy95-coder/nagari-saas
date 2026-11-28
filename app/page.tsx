import Link from "next/link";
import { ArrowRight, Building, Check, FileText, Smartphone, Shield, Lock, Users } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center">
                <Building className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-lg text-slate-900">Nagari SaaS</span>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/login" className="text-sm font-medium text-slate-600 hover:text-emerald-700 transition">Masuk</Link>
              <Link href="/verify" className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition"><FileText className="w-4 h-4" />Verifikasi Surat</Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section className="py-16 md:py-24 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
              {/* Left: Hero Text */}
              <div className="space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold border border-emerald-200"><Check className="w-3.5 h-3.5" />Siap Digunakan di Desa & Nagari</div>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-900 leading-tight">Digitalisasi Pemerintahan<br /><span className="text-emerald-700">Desa & Nagari</span></h1>
                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">Sistem Informasi Desa multi-tenant dengan isolasi data tingkat database, enkripsi NIK (AES-256-GCM), dan audit log append-only sesuai UU PDP.</p>

                <div className="flex flex-col sm:flex-row gap-3">
                  <Link href="/login" className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-700 text-white rounded-xl font-medium hover:bg-emerald-800 transition shadow-md hover:shadow-lg"><ArrowRight className="w-4 h-4" />Masuk ke Tenant Aktif</Link>
                  <Link href="/verify" className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-slate-200 rounded-xl font-medium text-slate-700 hover:bg-slate-50 transition"><FileText className="w-4 h-4" />Verifikasi Surat (QR)</Link>
                </div>

                {/* Feature Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6">
                  <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition"><div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 mb-3"><Building className="w-5 h-5" /></div><p className="text-sm font-semibold text-slate-900">Isolasi Tenant</p><p className="text-xs text-slate-500 mt-1">Setiap nagari memiliki data sendiri, tidak bercampur.</p></div>
                  <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition"><div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600 mb-3"><Smartphone className="w-5 h-5" /></div><p className="text-sm font-semibold text-slate-900">Ringan di HP</p><p className="text-xs text-slate-500 mt-1">Antarmuka ramah layar kecil untuk operator desa.</p></div>
                  <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition"><div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-600 mb-3"><Lock className="w-5 h-5" /></div><p className="text-sm font-semibold text-slate-900">Terenkripsi</p><p className="text-xs text-slate-500 mt-1">NIK terenkripsi AES-256-GCM, hanya tampil masked secara default.</p></div>
                </div>
              </div>

              {/* Right: Tenant Selection Card */}
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8">
                  <div className="flex items-center gap-2 mb-2"><Building className="w-5 h-5 text-emerald-600" /><h2 className="text-lg font-bold text-slate-900">Pilih Tenant Aktif</h2></div>
                  <p className="text-sm text-slate-500 mb-6">Akses data melalui subdomain desa/nagari Anda.</p>

                  <div className="space-y-3">
                    <Link href="http://nagari-ujicoba.localhost:3000/kependudukan" className="flex items-center justify-between px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-200 transition text-left group"><div><p className="font-medium text-slate-900 tabular-nums group-hover:text-emerald-700 transition">nagari-ujicoba</p><p className="text-xs text-slate-500">Desa Uji Coba • Slug aktif</p></div><ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 transition" /></Link>
                    <div className="border border-slate-200 rounded-xl p-1"><button className="w-full flex items-center justify-between px-4 py-3 text-left bg-white border-b border-slate-100 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"><div><p className="font-medium text-slate-400 tabular-nums">sungai-pua.desa.id</p><p className="text-xs text-slate-400">Contoh produksi</p></div><span className="text-xs text-slate-400">Tidak tersedia</span></button></div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-slate-200"><h3 className="text-sm font-semibold text-slate-700 mb-3">Tautan Penting</h3><ul className="space-y-2"><li><Link href="/login" className="flex items-center gap-2 text-sm text-emerald-700 hover:underline font-medium"><ArrowRight className="w-3.5 h-3.5" />Masuk sebagai Pengguna Desa</Link></li><li><Link href="/verify" className="flex items-center gap-2 text-sm text-emerald-700 hover:underline font-medium"><FileText className="w-3.5 h-3.5" />Verifikasi Keaslian Surat (QR)</Link></li></ul></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Security Features Section */}
        <section className="py-16 bg-white border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12"><h2 className="text-3xl font-bold text-slate-900 mb-4">Keamanan Terjamin</h2><p className="text-slate-600 max-w-2xl mx-auto">Didesain sesuai standar keamanan pemerintahan dengan perlindungan data yang komprehensif.</p></div>
            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center p-6"><div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center mx-auto mb-4"><Shield className="w-6 h-6 text-emerald-600" /></div><h3 className="font-semibold text-slate-900 mb-2">Multi-Tenant Isolation</h3><p className="text-sm text-slate-600">Isolasi data tingkat database dengan RLS, memastikan setiap nagari hanya melihat data miliknya sendiri.</p></div>
              <div className="text-center p-6"><div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center mx-auto mb-4"><Lock className="w-6 h-6 text-blue-600" /></div><h3 className="font-semibold text-slate-900 mb-2">Enkripsi AES-256</h3><p className="text-sm text-slate-600">Enkripsi NIK menggunakan AES-256-GCM, hanya tampil masked secara default untuk privasi maksimal.</p></div>
              <div className="text-center p-6"><div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center mx-auto mb-4"><Users className="w-6 h-6 text-purple-600" /></div><h3 className="font-semibold text-slate-900 mb-2">Audit Log Append-Only</h3><p className="text-sm text-slate-600">Pencatatan seluruh aktivitas ke dalam audit log sesuai UU PDP untuk transparansi dan kepatuhan.</p></div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-slate-500">© 2024 Nagari SaaS. Sistem Informasi Desa & Nagari.</p>
            <div className="flex items-center gap-6"><Link href="/login" className="text-sm text-slate-600 hover:text-emerald-700 transition">Masuk</Link><Link href="/verify" className="text-sm text-slate-600 hover:text-emerald-700 transition">Verifikasi Surat</Link></div>
          </div>
        </div>
      </footer>
    </div>
  );
}