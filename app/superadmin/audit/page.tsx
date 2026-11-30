import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, ArrowLeft } from "lucide-react";
import { getCurrentSession } from "@/lib/auth-session";
import { getAuditData } from "@/lib/superadmin-data";
import { PERAN_AGREGAT } from "@/lib/rbac";

export const dynamic = "force-dynamic";

const EVENT_LABEL: Record<string, string> = {
  DECRYPT_NIK: "NIK didekripsi",
  VIEW_NIK_FULL: "NIK dilihat penuh",
  EXPORT_EXCEL_PENDUDUK: "Ekspor Excel penduduk",
  IMPORT_EXCEL_PENDUDUK: "Impor Excel penduduk",
  TERBIT_SURAT: "Surat diterbitkan",
  MUTASI_PENDUDUK: "Mutasi penduduk",
  LOGIN: "Masuk",
  LOGOUT: "Keluar",
  UPDATE_PROFIL: "Ubah profil/pengguna",
  CREATE_PENDUDUK: "Penduduk dibuat",
  UPDATE_PENDUDUK: "Penduduk diubah",
  DELETE_PENDUDUK: "Penduduk dihapus",
  SEED_MASTER: "Seed master",
  SEED_SUPERADMIN: "Seed superadmin",
};

const SENSITIF = new Set(["DECRYPT_NIK", "VIEW_NIK_FULL", "EXPORT_EXCEL_PENDUDUK"]);

const uuidRe = /^[0-9a-f-]{36}$/i;

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ nagari?: string; event?: string }> | { nagari?: string; event?: string };
}) {
  const session = await getCurrentSession();
  if ((session?.user as { role?: string } | undefined)?.role !== PERAN_AGREGAT.SUPER_ADMIN_NASIONAL) {
    redirect("/login");
  }

  const sp = await searchParams;
  const tenantId = sp.nagari && uuidRe.test(sp.nagari) ? sp.nagari : undefined;
  const event = sp.event && sp.event in EVENT_LABEL ? sp.event : undefined;

  const { nagari, rows } = await getAuditData({ tenantId, event, limit: 100 });
  const fmt = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  });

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
          <h1 className="text-2xl font-bold text-navy sm:text-3xl">Log Audit</h1>
          <p className="mt-1 text-sm text-slate-600">
            100 aktivitas terbaru lintas nagari. Log bersifat append-only.
          </p>
        </div>

        <form method="get" className="card-soft grid gap-4 p-6 sm:grid-cols-3">
          <div>
            <label htmlFor="nagari" className="mb-1.5 block text-sm font-medium text-navy-700">Nagari</label>
            <select id="nagari" name="nagari" defaultValue={tenantId ?? ""} className="input-soft">
              <option value="">Semua nagari</option>
              {nagari.map((n) => (
                <option key={n.id} value={n.id}>{n.nama}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="event" className="mb-1.5 block text-sm font-medium text-navy-700">Jenis aktivitas</label>
            <select id="event" name="event" defaultValue={event ?? ""} className="input-soft">
              <option value="">Semua</option>
              {Object.entries(EVENT_LABEL).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button type="submit" className="btn-primary w-full">Terapkan</button>
          </div>
        </form>

        <div className="card-soft overflow-hidden">
          {rows.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">Belum ada aktivitas.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-canvas text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Waktu</th>
                    <th className="px-4 py-3 font-semibold">Nagari</th>
                    <th className="px-4 py-3 font-semibold">Aktivitas</th>
                    <th className="px-4 py-3 font-semibold">Peran</th>
                    <th className="px-6 py-3 font-semibold">Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {rows.map((r) => (
                    <tr key={r.id} className="hover:bg-canvas/60">
                      <td className="whitespace-nowrap px-6 py-3 tabular-nums text-slate-600">
                        {fmt.format(r.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-navy-700">{r.nagari}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                            SENSITIF.has(r.eventType)
                              ? "bg-amber-50 text-amber-700"
                              : "bg-navy-100 text-navy-700"
                          }`}
                        >
                          {EVENT_LABEL[r.eventType] ?? r.eventType}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-navy-700">{r.actorRole}</td>
                      <td className="px-6 py-3 text-slate-500">{r.targetTable ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
