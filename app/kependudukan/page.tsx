import { Users, FileText, ShieldAlert, Clock, UserPlus, LogOut, FileCheck, Activity } from "lucide-react";

export default function KependudukanDashboardPage() {
  const stats = [
    {
      title: "Total Penduduk",
      value: "12.450",
      icon: Users,
      color: "bg-emerald-100",
      textColor: "text-emerald-600",
    },
    {
      title: "Keluarga Kepala",
      value: "3.210",
      icon: FileText,
      color: "bg-blue-100",
      textColor: "text-blue-600",
    },
    {
      title: "Mutasi Bulan Ini",
      value: "42",
      icon: Clock,
      color: "bg-indigo-100",
      textColor: "text-indigo-600",
    },
    {
      title: "Audit Pending",
      value: "3",
      icon: ShieldAlert,
      color: "bg-amber-100",
      textColor: "text-amber-600",
    },
  ];

  const activities = [
    {
      icon: UserPlus,
      color: "bg-emerald-100 text-emerald-600",
      iconBg: "bg-emerald-100",
      title: "Penduduk baru terdaftar",
      time: "2 jam lalu",
      location: "RT 03",
    },
    {
      icon: LogOut,
      color: "bg-blue-100 text-blue-600",
      iconBg: "bg-blue-100",
      title: "Mutasi Pindah Keluar",
      time: "5 jam lalu",
      location: null,
    },
    {
      icon: ShieldAlert,
      color: "bg-amber-100 text-amber-600",
      iconBg: "bg-amber-100",
      title: "Audit: Dekripsi NIK",
      time: "Operator desa mencoba lihat NIK",
      location: null,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Dashboard Kependudukan</h1>
        <p className="text-slate-600 mt-2">Pantau data penduduk, keluarga, dan mutasi desa/nagari.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat) => (
          <div key={stat.title} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:shadow-md transition">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">{stat.title}</p>
                <p className="text-3xl font-bold text-slate-900 tabular-nums">{stat.value}</p>
              </div>
              <div className={stat.color + " w-12 h-12 rounded-xl flex items-center justify-center"}>
                <stat.icon className={"w-6 h-6 " + stat.textColor} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-600" />
            Aktivitas Terkini
          </h2>
        </div>
        <div className="space-y-4">
          {activities.map((activity, idx) => (
            <div key={idx} className="flex items-start gap-3 text-sm border-b border-slate-100 pb-4 last:border-0 last:pb-0">
              <div className={activity.iconBg + " w-10 h-10 rounded-xl flex items-center justify-center text-base font-semibold flex-shrink-0"}>
                <activity.icon className={"w-5 h-5 " + activity.color.split(' ')[1]} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900">{activity.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">{activity.time}{activity.location ? " • " + activity.location : ''}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}