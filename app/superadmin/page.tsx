import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Building2,
  Users,
  Landmark,
  Hourglass,
  ShieldAlert,
  Lock,
  ArrowUpRight,
  Home,
  ScrollText,
} from "lucide-react";
import { getLocalSuperadminConfig } from "@/lib/superadmin-mode";
import { getSuperadminData } from "@/lib/superadmin-data";
import { getCurrentSession } from "@/lib/auth-session";
import { PERAN_AGREGAT } from "@/lib/rbac";

export const dynamic = "force-dynamic";

const config = getLocalSuperadminConfig();
const isLocal = config.enabled;

export default async function SuperadminPage() {
  const session = await getCurrentSession();
  if ((session?.user as { role?: string } | undefined)?.role !== PERAN_AGREGAT.SUPER_ADMIN_NASIONAL) {
    redirect("/login");
  }

  let d: Awaited<ReturnType<typeof getSuperadminData>> | null = null;
  let gagal = false;
  try {
    d = await getSuperadminData();
  } catch {
    gagal = true;
  }

  const stats = d
    ? [
        { title: "Nagari Aktif", value: `${d.nagariAktif}/${d.totalNagari}`, icon: Landmark, tone: "bg-brand-50 text-brand-500" },
        { title: "Total Penduduk", value: d.totalPenduduk.toLocaleString("id-ID"), icon: Users, tone: "bg-emerald-50 text-emerald-600" },
        { title: "Pengguna Aktif", value: d.totalPengguna.toLocaleString("id-ID"), icon: Building2, tone: "bg-navy-100 text-navy-700" },
        { title: "Surat Menunggu", value: d.totalSurat.toLocaleString("id-ID"), icon: Hourglass, tone: "bg-amber-50 text-amber-600" },
      ]
    : [];

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-navy-100 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white shadow-soft">
              <Building2 className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-navy">Nagari SaaS</span>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`hidden items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider sm:inline-flex ${
                isLocal
                  ? "border-amber-200 bg-amber-50 text-amber-700"
                  : "border-navy-200 bg-canvas text-slate-600"
              }`}
            >
              {isLocal ? <ShieldAlert className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              {isLocal ? "Mode lokal" : "Terkunci"}
            </span>
            <Link href="/" className="btn-ghost gap-2">
              <Home className="h-4 w-4" />
              Beranda
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy sm:text-3xl">Dashboard Pengawas</h1>
            <p className="mt-1 text-sm text-slate-600">Ringkasan seluruh nagari di platform.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/superadmin/nagari" className="btn-ghost gap-2">
              <Landmark className="h-4 w-4" />
              Kelola Nagari
            </Link>
            <Link href="/superadmin/audit" className="btn-ghost gap-2">
              <ScrollText className="h-4 w-4" />
              Log Audit
            </Link>
            <Link href="/superadmin/pengguna" className="btn-primary gap-2">
              <Users className="h-4 w-4" />
              Kelola Pengguna
            </Link>
          </div>
        </div>

        {gagal || !d ? (
          <div className="card-soft p-8 text-center text-sm text-slate-600">
            Data nagari tidak dapat dimuat. Periksa koneksi database.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {stats.map((s) => (
                <div key={s.title} className="card-soft p-6 transition hover:shadow-soft-lg">
                  <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${s.tone}`}>
                    <s.icon className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-medium text-slate-500">{s.title}</p>
                  <p className="mt-1 text-3xl font-bold tabular-nums text-navy">{s.value}</p>
                </div>
              ))}
            </div>

            <div className="card-soft overflow-hidden">
              <div className="border-b border-navy-100 px-6 py-4">
                <h2 className="text-lg font-bold tracking-tight text-navy">Daftar Nagari</h2>
              </div>
              {d.rows.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">Belum ada nagari.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-canvas text-xs uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-6 py-3 font-semibold">Nagari</th>
                        <th className="px-4 py-3 text-right font-semibold">Penduduk</th>
                        <th className="px-4 py-3 text-right font-semibold">Pengguna</th>
                        <th className="px-4 py-3 text-right font-semibold">Surat</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-6 py-3" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy-100">
                      {d.rows.map((r) => (
                        <tr key={r.id} className="hover:bg-canvas/60">
                          <td className="px-6 py-4">
                            <p className="font-semibold text-navy">{r.nama}</p>
                            <p className="text-xs text-slate-500">{r.slug}</p>
                          </td>
                          <td className="px-4 py-4 text-right tabular-nums text-navy">{r.penduduk.toLocaleString("id-ID")}</td>
                          <td className="px-4 py-4 text-right tabular-nums text-navy">{r.pengguna}</td>
                          <td className="px-4 py-4 text-right tabular-nums text-navy">{r.suratMenunggu}</td>
                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                r.aktif ? "bg-emerald-50 text-emerald-700" : "bg-navy-100 text-slate-600"
                              }`}
                            >
                              {r.aktif ? "Aktif" : "Nonaktif"}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <a
                              href={`http://${r.slug}.localhost:3000/kependudukan`}
                              className="inline-flex items-center gap-1 font-semibold text-brand-500 hover:text-brand-600"
                            >
                              Buka <ArrowUpRight className="h-4 w-4" />
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        <p className="rounded-card bg-navy-900 px-6 py-4 text-sm text-slate-300">
          Semua aksi sensitif dicatat di log_aktivitas (append-only). Mode lokal hanya untuk pengembangan.
        </p>
      </main>
    </div>
  );
}
