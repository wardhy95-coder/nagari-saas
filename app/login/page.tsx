"use client";

import { useState } from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  Mail,
  Lock,
  ShieldAlert,
  ArrowRight,
  Building2,
  Check,
  Loader2,
} from "lucide-react";
import { isLocalSuperadminMode } from "@/lib/superadmin-mode";

const isLocal = isLocalSuperadminMode();

const highlights = [
  "Data setiap nagari terisolasi di tingkat database",
  "NIK terenkripsi AES-256-GCM, tampil masked",
  "Audit log append-only sesuai UU PDP",
];

type Mode = "staf" | "pengawas" | null;

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const params = useSearchParams();
  const sebagai = params.get("sebagai");
  const mode: Mode = sebagai === "staf" || sebagai === "pengawas" ? sebagai : null;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await authClient.signIn.email({
        email,
        password,
      });

      if (response.error) {
        setError(response.error.message || "Login gagal.");
        return;
      }

      const isPengawas =
        (response.data?.user as { role?: string } | undefined)?.role ===
        "SUPER_ADMIN_NASIONAL";

      // Jalur harus sesuai akun: akun salah jalur dikeluarkan lagi agar tidak "nyasar".
      if (mode === "staf" && isPengawas) {
        await authClient.signOut();
        setError("Akun ini akun pengawas. Gunakan tombol Masuk Pengawas di beranda.");
        return;
      }
      if (mode === "pengawas" && !isPengawas) {
        await authClient.signOut();
        setError("Akun ini bukan akun pengawas. Gunakan tombol Masuk Staf Nagari.");
        return;
      }

      router.push(isPengawas ? "/superadmin" : "/kependudukan");
      router.refresh();
    } catch (err) {
      setError("Terjadi kesalahan saat login.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-2">
      {/* Panel merek (desktop) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-brand-500 p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute bottom-24 right-16 h-24 w-24 rounded-full bg-amber-400/30" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
            <Building2 className="h-6 w-6" />
          </div>
          <span className="text-xl font-bold tracking-tight">Nagari SaaS</span>
        </div>

        <div className="relative space-y-8">
          <div className="space-y-4">
            <h2 className="text-4xl font-bold leading-tight">
              Digitalisasi pemerintahan
              <br />
              desa &amp; nagari.
            </h2>
            <p className="max-w-md text-base text-white/80">
              Kelola data penduduk, mutasi, dan surat dalam satu sistem yang
              aman dan mudah dipakai operator desa.
            </p>
          </div>
          <ul className="space-y-3">
            {highlights.map((item) => (
              <li key={item} className="flex items-center gap-3 text-sm text-white/90">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-400/25 text-emerald-200">
                  <Check className="h-3.5 w-3.5" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm text-white/60">
          &copy; Nagari SaaS. Sistem Informasi Desa &amp; Nagari.
        </p>
      </aside>

      {/* Formulir */}
      <main className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          {/* Logo (mobile) */}
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500 text-white shadow-soft">
              <Building2 className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-navy">Nagari SaaS</span>
          </div>

          <div className="rounded-card border border-navy-100 bg-white p-8 shadow-soft">
            <div className="mb-6 flex items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold text-navy">
                  {mode === "pengawas" ? "Masuk Pengawas" : mode === "staf" ? "Masuk Staf Nagari" : "Masuk"}
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  {mode === "pengawas"
                    ? "Pantau seluruh nagari di platform."
                    : "Akses sistem desa/nagari Anda."}
                </p>
              </div>
              {isLocal && mode === "pengawas" && (
                <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                    pengawas lokal
                  </span>
                </div>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
              >
                <ShieldAlert className="h-4 w-4 shrink-0" /> {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-navy-700"
                >
                  <Mail className="h-4 w-4 text-navy-300" />
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  className="input-soft"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-navy-700"
                >
                  <Lock className="h-4 w-4 text-navy-300" />
                  Kata Sandi
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  className="input-soft"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full gap-2 py-3"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
                {loading ? "Memproses..." : "Masuk"}
              </button>
            </form>
          </div>

          <p className="mt-4 text-center text-xs text-slate-400">
            NIK penduduk ditampilkan secara masked (terenkripsi) sesuai UU PDP.
          </p>
        </div>
      </main>
    </div>
  );
}