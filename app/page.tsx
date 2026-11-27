import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-lg p-8 text-center md:text-left">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">
          Nagari SaaS
        </h1>
        <p className="text-slate-600 mb-6">
          Sistem Informasi dan Digitalisasi Desa / Nagari Multi-Tenant dengan
          isolasi data tingkat database, enkripsi NIK (AES-256-GCM), dan audit log
          append-only.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <Link
            href="/login"
            className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition"
          >
            Masuk sebagai Pengguna Desa
          </Link>
        </div>

        <div className="border-t border-slate-200 pt-6 text-sm text-slate-500">
          <p className="mb-2">Contoh subdomain tenant:</p>
          <ul className="list-disc list-inside text-left space-y-1">
            <li>nagari-sungaipua.desa.id</li>
            <li>desa-padangpanjang.desa.id</li>
            <li>kelurahan-koto-tinggi.desa.id</li>
          </ul>
        </div>
      </div>
    </div>
  );
}