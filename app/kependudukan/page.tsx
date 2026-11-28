import { Users, FileText, ShieldAlert, Clock } from "lucide-react";

export default function KependudukanDashboardPage() {
  const stats = [
    {
      title: "Total Penduduk",
      value: "12.450",
      icon: Users,
      color: "bg-emerald-500",
    },
    {
      title: "Keluarga Kepala",
      value: "3.210",
      icon: FileText,
      color: "bg-emerald-600",
    },
    {
      title: "Mutasi Bulan Ini",
      value: "42",
      icon: Clock,
      color: "bg-blue-500",
    },
    {
      title: "Audit Pending",
      value: "3",
      icon: ShieldAlert,
      color: "bg-amber-500",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tabular-nums">Dashboard Kependudukan</h1>
        <p className="text-slate-600 mt-1">
          Pantai data penduduk, keluarga, dan mutasi desa/nagari.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div
            key={stat.title}
            className="bg-white rounded-xl shadow-sm p-6 border border-slate-200"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">{stat.title}</p>
                <p className="text-2xl font-bold text-slate-900 tabular-nums">{stat.value}</p>
              </div>
              <div className={`w-10 h-10 rounded-lg ${stat.color} flex items-center justify-center text-white`}>
                <stat.icon className="w-5 h-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Aktivitas Terkini</h2>
        <div className="space-y-3">
          <div className="flex items-center gap-3 text-sm">
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">
              +
            </div>
            <div>
              <p className="text-slate-900 font-medium">Penduduk baru terdaftar</p>
              <p className="text-xs text-slate-500">2 jam lalu • RT 03</p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-xs font-bold">
              M
            </div>
            <div>
              <p className="text-slate-900 font-medium">Mutasi Pindah Keluar</p>
              <p className="text-xs text-slate-500">5 jam lalu</p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <div className="w-8 h-8 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-xs font-bold">
              !
            </div>
            <div>
              <p className="text-slate-900 font-medium">Audit: Dekripsi NIK</p>
              <p className="text-xs text-slate-500">Operator desa mencoba lihat NIK</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}