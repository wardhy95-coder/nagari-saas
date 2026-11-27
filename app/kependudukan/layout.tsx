"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/kependudukan", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/kependudukan/penduduk", label: "Penduduk", icon: "Users" },
  { href: "/kependudukan/mutasi", label: "Mutasi", icon: "Share2" },
];

export default function KependudukanLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white hidden md:flex flex-col">
        <div className="p-6 border-b border-slate-800">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <span className="text-blue-400">🏘️</span> Nagari
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Digitalisasi Kependudukan
          </p>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? "bg-blue-600/20 text-blue-100 border-r-4 border-blue-500"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <span className="text-slate-400">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto bg-slate-50 p-6 md:p-8">
        {children}
      </div>
    </div>
  );
}