"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Menu,
  X,
  LayoutDashboard,
  Users,
  Share2,
  FileText,
  QrCode,
  LogOut,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { isLocalSuperadminMode } from "@/lib/superadmin-mode";

interface ShellTenantProps {
  children: React.ReactNode;
  tenantName?: string;
  tenantSlug?: string;
  roleLabel?: string;
  roleKey?: string;
}

const isLocal = isLocalSuperadminMode();

const navItems = [
  { href: "/kependudukan", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/kependudukan/penduduk", label: "Penduduk", icon: "Users" },
  { href: "/kependudukan/mutasi", label: "Mutasi", icon: "Share2" },
  { href: "/surat", label: "Surat", icon: "FileText" },
  { href: "/surat/buat", label: "Buat Surat", icon: "FileText" },
  { href: "/verify", label: "Verifikasi QR", icon: "QrCode" },
];

const iconMap: Record<string, any> = {
  LayoutDashboard,
  Users,
  Share2,
  FileText,
  QrCode,
};

export function ShellTenant({
  children,
  tenantName = "Nagari Ujicoba",
  tenantSlug = "nagari-ujicoba",
  roleLabel = "Operator",
  roleKey = "OPERATOR",
}: ShellTenantProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/30 md:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      {/* Sidebar */}
      <aside
        className={`
          fixed inset-0 z-30 w-64 bg-slate-900 text-white transform transition-transform duration-300
          -translate-x-full md:relative md:translate-x-0 md:flex md:flex-col border-r border-slate-800
        `}
      >
        <div className="flex items-center justify-between p-6 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400"><Building2 className="w-5 h-5" /></div>
            <span className="font-bold text-lg tracking-tight">{tenantName}</span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-1 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Tenant: <span className="text-slate-200">{tenantSlug}</span>
        </div>

        <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = iconMap[item.icon];
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? "bg-emerald-900/20 text-emerald-100 border-r-4 border-emerald-500"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <div className="w-8 flex items-center justify-center"><Icon className="w-4 h-4 text-slate-400 group-hover:text-slate-200" /></div>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-100">{roleLabel}</p>
              <p className="text-xs text-slate-500">{roleKey}</p>
            </div>
          </div>
          {isLocal && (
            <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              <span className="text-xs font-semibold text-amber-700">Superadmin Lokal Aktif</span>
            </div>
          )}
          <div className="mt-4">
            <Button
              onClick={() => window.location.assign("/login")}
              variant="outline"
              className="w-full text-sm text-slate-300 border-slate-700 hover:bg-slate-800 hover:text-white flex items-center justify-between gap-2 rounded-xl"
            >
              Keluar
              <LogOut className="w-3 h-3 ml-2" />
            </Button>
          </div>
        </div>
      </aside>
      {/* Main Content */}
      <div className="flex-1 overflow-y-auto bg-slate-50 p-4 md:p-6 lg:p-8">
        {/* Mobile header */}
        <div className="md:hidden flex items-center justify-between mb-4">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-200"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400"><Building2 className="w-5 h-5" /></div>
            <span className="font-bold text-sm tracking-tight text-slate-900 hidden sm:inline">{tenantName}</span>
          </div>
        </div>

        {children}
      </div>
    </div>
  );
}