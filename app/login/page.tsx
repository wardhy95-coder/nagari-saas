"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Mail, Lock, ShieldAlert, ArrowRight } from "lucide-react";
import { isLocalSuperadminMode } from "@/lib/superadmin-mode";

const isLocal = isLocalSuperadminMode();

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    try {
      const response = await authClient.signIn.email({
        email,
        password,
      });

      if (response.error) {
        setError(response.error.message || "Login gagal.");
        return;
      }

      router.push((response.data?.user as { role?: string } | undefined)?.role === "SUPER_ADMIN_NASIONAL" ? "/superadmin" : "/kependudukan");
      router.refresh();
    } catch (err) {
      setError("Terjadi kesalahan saat login.");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200 p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Masuk</h1>
            <p className="text-sm text-slate-500">Akses sistem desa/nagari Anda.</p>
          </div>
          {isLocal && (
            <div className="flex items-center gap-1 px-2 py-1 rounded bg-amber-500/10 border border-amber-200">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">superadmin lokal</span>
            </div>
          )}
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-100 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4" /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1">
              <Mail className="w-4 h-4 text-slate-400" />
              Email / Username
            </label>
            <input
              type="email"
              required
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1">
              <Lock className="w-4 h-4 text-slate-400" />
              Kata Sandi
            </label>
            <input
              type="password"
              required
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="w-full px-4 py-3 bg-emerald-700 text-white rounded-xl font-medium hover:bg-emerald-800 transition disabled:opacity-70 flex items-center justify-center gap-2"
          >
            <ArrowRight className="w-4 h-4" /> Masuk
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Belum memiliki akun?{" "}
          <a href="/register" className="text-emerald-600 hover:underline font-medium">
            Daftar
          </a>
        </p>

        <p className="mt-4 text-center text-xs text-slate-400">
          NIK warga ditampilkan secara masked (terenkripsi) sesuai UU PDP.
        </p>
      </div>
    </div>
  );
}