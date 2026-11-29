import { headers } from "next/headers";
import {
  Users,
  FileText,
  Clock,
  Hourglass,
  Activity,
  ArrowRight,
  KeyRound,
  FileDown,
  FileUp,
  FilePlus2,
  ArrowLeftRight,
  UserPlus,
  UserCog,
  UserMinus,
  LogIn,
  LogOut,
  Shield,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { getDashboardData } from "@/lib/dashboard";
import { getCurrentSession } from "@/lib/auth-session";
import { BarList, Donut, LineChart } from "@/components/dashboard/Charts";

export const dynamic = "force-dynamic";

const eventMeta: Record<string, { label: string; icon: LucideIcon; tone: string }> = {
  CREATE_PENDUDUK: { label: "Penduduk baru terdaftar", icon: UserPlus, tone: "bg-emerald-50 text-emerald-600" },
  UPDATE_PENDUDUK: { label: "Data penduduk diperbarui", icon: UserCog, tone: "bg-brand-50 text-brand-500" },
  DELETE_PENDUDUK: { label: "Data penduduk dihapus", icon: UserMinus, tone: "bg-amber-50 text-amber-600" },
  MUTASI_PENDUDUK: { label: "Mutasi penduduk dicatat", icon: ArrowLeftRight, tone: "bg-brand-50 text-brand-500" },
  TERBIT_SURAT: { label: "Surat diterbitkan", icon: FilePlus2, tone: "bg-emerald-50 text-emerald-600" },
  DECRYPT_NIK: { label: "Audit: NIK didekripsi", icon: KeyRound, tone: "bg-amber-50 text-amber-600" },
  VIEW_NIK_FULL: { label: "Audit: NIK dilihat penuh", icon: KeyRound, tone: "bg-amber-50 text-amber-600" },
  EXPORT_EXCEL_PENDUDUK: { label: "Ekspor Excel penduduk", icon: FileDown, tone: "bg-navy-100 text-navy-700" },
  IMPORT_EXCEL_PENDUDUK: { label: "Impor Excel penduduk", icon: FileUp, tone: "bg-navy-100 text-navy-700" },
  LOGIN: { label: "Pengguna masuk", icon: LogIn, tone: "bg-navy-100 text-navy-700" },
  LOGOUT: { label: "Pengguna keluar", icon: LogOut, tone: "bg-navy-100 text-navy-700" },
};

function waktuRelatif(d: Date) {
  const menit = Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 60000));
  if (menit < 1) return "baru saja";
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.round(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  return `${Math.round(jam / 24)} hari lalu`;
}

export default async function KependudukanDashboardPage() {
  const headerStore = await headers();
  const tenantId = headerStore.get("x-tenant-id");

  if (!tenantId) {
    return (
      <div className="card-soft p-8 text-slate-600">
        <h2 className="mb-2 text-lg font-bold text-navy">Nagari tidak terdeteksi</h2>
        <p className="text-sm">
          Akses melalui subdomain nagari, contoh{" "}
          <code className="font-mono text-slate-500">nagari-ujicoba.localhost:3000</code>.
        </p>
      </div>
    );
  }

  let nama = "";
  try {
    const session = await getCurrentSession();
    nama = session?.user?.name ?? "";
  } catch {
    nama = "";
  }

  const d = await getDashboardData(tenantId);

  const stats = [
    { title: "Total Penduduk", value: d.totalPenduduk, icon: Users, tone: "bg-brand-50 text-brand-500" },
    { title: "Kepala Keluarga", value: d.totalKeluarga, icon: FileText, tone: "bg-emerald-50 text-emerald-600" },
    { title: "Mutasi Bulan Ini", value: d.mutasiBulanIni, icon: Clock, tone: "bg-navy-100 text-navy-700" },
    { title: "Surat Menunggu", value: d.suratMenunggu, icon: Hourglass, tone: "bg-amber-50 text-amber-600" },
  ];

  return (
    <div className="space-y-6">
      {/* Kartu sorotan */}
      <div className="relative overflow-hidden rounded-card bg-gradient-to-br from-brand-500 to-brand-700 p-6 text-white shadow-soft-lg sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-amber-400/20" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-white/70">Selamat datang{nama ? "," : ""}</p>
            <h2 className="mt-1 text-2xl font-bold sm:text-3xl">{nama || "Operator Nagari"}</h2>
            <p className="mt-2 max-w-md text-sm text-white/80">
              {d.suratMenunggu > 0
                ? `${d.suratMenunggu} surat menunggu diperiksa atau ditandatangani.`
                : "Tidak ada surat yang menunggu. Semua beres."}
            </p>
          </div>
          <Link
            href="/surat"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-brand-600 shadow-soft transition hover:bg-brand-50"
          >
            Lihat surat <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Statistik */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.title} className="card-soft p-6 transition hover:shadow-soft-lg">
            <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${s.tone}`}>
              <s.icon className="h-6 w-6" />
            </div>
            <p className="text-sm font-medium text-slate-500">{s.title}</p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-navy">
              {s.value.toLocaleString("id-ID")}
            </p>
          </div>
        ))}
      </div>

      {/* Grafik */}
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="card-soft p-6 lg:col-span-3">
          <h2 className="mb-1 text-lg font-bold tracking-tight text-navy">Tren Mutasi</h2>
          <p className="mb-4 text-sm text-slate-500">Jumlah mutasi 6 bulan terakhir.</p>
          <LineChart data={d.trenMutasi} />
        </div>
        <div className="card-soft p-6 lg:col-span-2">
          <h2 className="mb-1 text-lg font-bold tracking-tight text-navy">Jenis Kelamin</h2>
          <p className="mb-5 text-sm text-slate-500">Penduduk berstatus hidup.</p>
          <Donut lakiLaki={d.gender.lakiLaki} perempuan={d.gender.perempuan} />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card-soft p-6">
          <h2 className="mb-1 text-lg font-bold tracking-tight text-navy">Penduduk per Wilayah</h2>
          <p className="mb-5 text-sm text-slate-500">Delapan wilayah dengan penduduk terbanyak.</p>
          <BarList data={d.perWilayah} />
        </div>

        <div className="card-soft p-6">
          <div className="mb-5 flex items-center gap-2">
            <Activity className="h-5 w-5 text-brand-500" />
            <h2 className="text-lg font-bold tracking-tight text-navy">Aktivitas Terkini</h2>
          </div>
          {d.aktivitas.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Belum ada aktivitas.</p>
          ) : (
            <div className="divide-y divide-navy-100">
              {d.aktivitas.map((a, i) => {
                const m = eventMeta[a.eventType] ?? {
                  label: a.eventType,
                  icon: Shield,
                  tone: "bg-navy-100 text-navy-700",
                };
                return (
                  <div key={i} className="flex items-start gap-3 py-4 first:pt-0 last:pb-0">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${m.tone}`}>
                      <m.icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-navy">{m.label}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {waktuRelatif(a.createdAt)} • {a.actorRole}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
