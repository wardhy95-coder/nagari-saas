import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, ArrowLeft } from "lucide-react";
import { getCurrentSession } from "@/lib/auth-session";
import { getPenggunaData } from "@/lib/superadmin-data";
import { PERAN_AGREGAT } from "@/lib/rbac";
import { FormPengguna } from "@/components/superadmin/FormPengguna";
import { AksiPengguna } from "@/components/superadmin/AksiPengguna";

export const dynamic = "force-dynamic";

export default async function PenggunaPage() {
  const session = await getCurrentSession();
  if ((session?.user as { role?: string } | undefined)?.role !== PERAN_AGREGAT.SUPER_ADMIN_NASIONAL) {
    redirect("/login");
  }

  const { rows, nagari } = await getPenggunaData();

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
          <Link href="/superadmin" className="btn-ghost gap-2">
            <ArrowLeft className="h-4 w-4" />
            Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold text-navy sm:text-3xl">Kelola Pengguna</h1>
          <p className="mt-1 text-sm text-slate-600">Akun operator, wali nagari, dan perangkat lainnya.</p>
        </div>

        <FormPengguna nagari={nagari} />

        <div className="card-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-canvas text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">Pengguna</th>
                  <th className="px-4 py-3 font-semibold">Nagari</th>
                  <th className="px-4 py-3 font-semibold">Peran</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-100">
                {rows.map((r) => (
                  <tr key={r.id} className="align-top hover:bg-canvas/60">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-navy">{r.nama}</p>
                      <p className="text-xs text-slate-500">{r.email}</p>
                    </td>
                    <td className="px-4 py-4 text-navy-700">{r.nagari}</td>
                    <td className="px-4 py-4 text-navy-700">{r.peran}</td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          r.aktif ? "bg-emerald-50 text-emerald-700" : "bg-navy-100 text-slate-600"
                        }`}
                      >
                        {r.aktif ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <AksiPengguna tenantId={r.tenantId} penggunaId={r.id} aktif={r.aktif} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
