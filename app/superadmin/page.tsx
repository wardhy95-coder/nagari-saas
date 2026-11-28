import Link from "next/link";
import { isLocalSuperadminMode, getLocalSuperadminConfig } from "@/lib/superadmin-mode";
import { ShieldAlert, Building, Globe, Lock, Monitor } from "lucide-react";

const config = getLocalSuperadminConfig();
const isLocal = config.enabled;

export default function SuperadminPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-12">
      <div className="max-w-4xl w-full space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tabular-nums">Superadmin Lokal</h1>
          <p className="text-slate-600 mt-1">
            Panel pengelolaan platform Nagari SaaS. Hingga sini hanya antarmuka;
            guard keamanan (isLocalSuperadminMode) tetap di backend.
          </p>
        </div>

        {/* Status indicator */}
        <div className={`rounded-xl border p-6 ${
          isLocal
            ? "bg-amber-50 border-amber-200"
            : "bg-slate-100 border-slate-200"
        }`}>
          <div className="flex items-start gap-4">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
              isLocal ? "bg-amber-500 text-white" : "bg-slate-200 text-slate-600"
            }`}>
              {isLocal ? (
                <ShieldAlert className="w-5 h-5" />
              ) : (
                <Lock className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {isLocal ? "Aktif (Development)" : "Nonaktif (Production)"}
              </h2>
              <p className="text-sm text-slate-600">
                Mode superadmin lokal {isLocal ? "diizinkan" : "dikunci"} di lingkungan ini.
                {isLocal ? "Hanya untuk pengembangan dan uji coba UU PDP." : "Aktifkan hanya di staging/darurat dengan ENABLE_LOCAL_SUPERADMIN=true."}
              </p>
            </div>
          </div>
        </div>

        {/* Config info */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wider mb-4">Konfigurasi</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
              <p className="text-xs text-slate-500 uppercase">Produksi</p>
              <p className="font-mono text-sm text-slate-900 tabular-nums">
                {config.production ? "Ya" : "Tidak"}
              </p>
            </div>
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
              <p className="text-xs text-slate-500 uppercase">Flag Eksplisit</p>
              <p className="font-mono text-sm text-slate-900 tabular-nums">
                {config.explicitFlag ? "Ya" : "Tidak"}
              </p>
            </div>
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
              <p className="text-xs text-slate-500 uppercase">Aktif</p>
              <p className={`font-mono text-sm font-bold ${isLocal ? "text-emerald-700" : "text-red-600"} tabular-nums`}>
                {isLocal ? "Ya" : "Tidak"}
              </p>
            </div>
          </div>
        </div>

        {/* Quick links */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wider mb-4">Tautan Cepat</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Link
              href="/"
              className="flex items-center gap-3 px-4 py-3 rounded-xl border border-slate-200 hover:bg-emerald-50 hover:border-emerald-200 transition"
            >
              <Building className="w-4 h-4 text-emerald-600" />
              <span className="text-sm font-medium text-slate-900">Kembali ke Beranda</span>
            </Link>
            <Link
              href="/login"
              className="flex items-center gap-3 px-4 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition"
            >
              <Globe className="w-4 h-4 text-slate-500" />
              <span className="text-sm font-medium text-slate-900">Halaman Login</span>
            </Link>
            <Link
              href="/verify"
              className="flex items-center gap-3 px-4 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition"
            >
              <Monitor className="w-4 h-4 text-slate-500" />
              <span className="text-sm font-medium text-slate-900">Verifikasi Surat (QR)</span>
            </Link>
          </div>
        </div>

        <div className="bg-slate-900 rounded-xl p-6 text-slate-300">
          <h3 className="text-sm font-semibold text-slate-100 uppercase tracking-wider mb-3">Peringatan Keamanan</h3>
          <ul className="text-sm space-y-1 list-disc list-inside">
            <li>Jangan ubah skema database, withTenant(), kebijakan RLS, atau kriptografi NIK.</li>
            <li>Mode superadmin lokal hanya untuk pengembangan, tidak untuk produksi.</li>
            <li>Semua aksi sensitif dicatat dalam log_aktivitas (append-only).</li>
          </ul>
        </div>
      </div>
    </div>
  );
}