import { Users, FileText, ShieldAlert, Clock } from "lucide-react";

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tabular-nums tracking-tight">Dashboard Kependudukan</h1>
        <p className="text-slate-600 mt-2">
          Pantai data penduduk, keluarga, dan mutasi desa/nagari.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat) => (
          <div key={stat.title} className="card-soft p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                  {stat.title}
                </p>
                <p className="text-3xl font-bold text-slate-900 tabular-nums mt-1">
                  {stat.value}
                </p>
              </div>
              <div className={`w-12 h-12 rounded-xl ${stat.color} flex items-center justify-center`}>
                <stat.icon className="w-6 h-6 ${stat.textColor}" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card-soft p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight">Aktivitas Terkini</h2>
        </div>
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-sm border-b border-slate-100 pb-4 last:border-0">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center text-lg font-bold">
              +
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Penduduk baru terdaftar</p>
              <p className="text-xs text-slate-500">2 jam lalu • RT 03</p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-sm border-b border-slate-100 pb-4 last:border-0">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center text-lg font-bold">
              M
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Mutasi Pindah Keluar</p>
              <p className="text-xs text-slate-500">5 jam lalu</p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-sm last:border-0">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center text-lg font-bold">
              !
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Audit: Dekripsi NIK</p>
              <p className="text-xs text-slate-500">Operator desa mencoba lihat NIK</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}