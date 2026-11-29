import {
  Users,
  FileText,
  ShieldAlert,
  Clock,
  UserPlus,
  LogOut,
  Activity,
} from "lucide-react";

const stats = [
  {
    title: "Total Penduduk",
    value: "12.450",
    icon: Users,
    tone: "bg-brand-50 text-brand-500",
  },
  {
    title: "Keluarga Kepala",
    value: "3.210",
    icon: FileText,
    tone: "bg-emerald-50 text-emerald-600",
  },
  {
    title: "Mutasi Bulan Ini",
    value: "42",
    icon: Clock,
    tone: "bg-navy-100 text-navy-700",
  },
  {
    title: "Audit Pending",
    value: "3",
    icon: ShieldAlert,
    tone: "bg-amber-50 text-amber-600",
  },
];

const activities = [
  {
    icon: UserPlus,
    tone: "bg-emerald-50 text-emerald-600",
    title: "Penduduk baru terdaftar",
    time: "2 jam lalu",
    location: "RT 03" as string | null,
  },
  {
    icon: LogOut,
    tone: "bg-brand-50 text-brand-500",
    title: "Mutasi Pindah Keluar",
    time: "5 jam lalu",
    location: null as string | null,
  },
  {
    icon: ShieldAlert,
    tone: "bg-amber-50 text-amber-600",
    title: "Audit: Dekripsi NIK",
    time: "Operator desa mencoba lihat NIK",
    location: null as string | null,
  },
];

export default function KependudukanDashboardPage() {
  return (
    <div className="space-y-6">
      <p className="text-slate-600">
        Pantau data penduduk, keluarga, dan mutasi desa/nagari.
      </p>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.title} className="card-soft p-6 transition hover:shadow-soft-lg">
            <div
              className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${stat.tone}`}
            >
              <stat.icon className="h-6 w-6" />
            </div>
            <p className="text-sm font-medium text-slate-500">{stat.title}</p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-navy">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="card-soft p-6">
        <div className="mb-5 flex items-center gap-2">
          <Activity className="h-5 w-5 text-brand-500" />
          <h2 className="text-lg font-bold tracking-tight text-navy">Aktivitas Terkini</h2>
        </div>
        <div className="divide-y divide-navy-100">
          {activities.map((activity, idx) => (
            <div key={idx} className="flex items-start gap-3 py-4 first:pt-0 last:pb-0">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${activity.tone}`}
              >
                <activity.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-navy">{activity.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {activity.time}
                  {activity.location ? " • " + activity.location : ""}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}