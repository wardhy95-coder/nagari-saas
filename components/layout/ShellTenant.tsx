"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { useState } from "react";
import {
  Menu,
  X,
  LayoutDashboard,
  Users,
  ArrowLeftRight,
  FileText,
  FilePlus,
  QrCode,
  MapPin,
  UserCircle,
  LogOut,
  Building2,
  type LucideIcon,
} from "lucide-react";
import { isLocalSuperadminMode } from "@/lib/superadmin-mode";

interface ShellTenantProps {
  children: React.ReactNode;
  tenantName?: string;
  tenantSlug?: string;
  roleLabel?: string;
  roleKey?: string;
}

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const isLocal = isLocalSuperadminMode();

const navGroups: NavGroup[] = [
  {
    title: "Kependudukan",
    items: [
      { href: "/kependudukan", label: "Dashboard", icon: LayoutDashboard },
      { href: "/kependudukan/penduduk", label: "Penduduk", icon: Users },
      { href: "/kependudukan/mutasi", label: "Mutasi", icon: ArrowLeftRight },
      { href: "/kependudukan/wilayah", label: "Wilayah", icon: MapPin },
    ],
  },
  {
    title: "Administrasi",
    items: [
      { href: "/surat", label: "Surat", icon: FileText },
      { href: "/surat/buat", label: "Buat Surat", icon: FilePlus },
      { href: "/verify", label: "Verifikasi QR", icon: QrCode },
    ],
  },
  {
    title: "Akun",
    items: [{ href: "/kependudukan/profil", label: "Profil", icon: UserCircle }],
  },
];

const allItems = navGroups.flatMap((g) => g.items);

/** Menu aktif = href terpanjang yang cocok, agar /surat tidak ikut aktif di /surat/buat. */
function findActiveHref(pathname: string): string | null {
  const matches = allItems
    .filter((i) => pathname === i.href || pathname.startsWith(i.href + "/"))
    .sort((a, b) => b.href.length - a.href.length);
  return matches[0]?.href ?? null;
}

export function ShellTenant({
  children,
  tenantName = "Nagari Ujicoba",
  tenantSlug = "nagari-ujicoba",
  roleLabel = "Operator",
  roleKey = "OPERATOR",
}: ShellTenantProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeHref = findActiveHref(pathname);
  const activeItem = allItems.find((i) => i.href === activeHref);

  return (
    <div className="flex h-screen overflow-hidden bg-canvas">
      {/* Overlay mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-navy-900/40 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-navy-100 bg-white transition-transform duration-300 md:static md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Identitas tenant */}
        <div className="flex items-center justify-between px-6 py-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white shadow-soft">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-bold leading-tight text-navy">
                {tenantName}
              </p>
              <p className="truncate text-xs text-navy-500">{tenantSlug}</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-navy-500 hover:bg-canvas hover:text-navy md:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigasi */}
        <nav className="flex-1 space-y-6 overflow-y-auto px-4 pb-4">
          {navGroups.map((group) => (
            <div key={group.title}>
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-navy-300">
                {group.title}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.href === activeHref;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                        isActive
                          ? "bg-brand-50 font-semibold text-brand-600"
                          : "font-medium text-navy-500 hover:bg-canvas hover:text-navy"
                      }`}
                    >
                      {isActive && (
                        <span className="absolute -left-4 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-brand-500" />
                      )}
                      <Icon
                        className={`h-[18px] w-[18px] ${
                          isActive
                            ? "text-brand-500"
                            : "text-navy-300 group-hover:text-navy-500"
                        }`}
                      />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Pengguna */}
        <div className="space-y-3 border-t border-navy-100 p-4">
          {isLocal && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <span className="text-xs font-semibold text-navy-700">
                Superadmin Lokal Aktif
              </span>
            </div>
          )}
          <div className="flex items-center gap-3 rounded-xl bg-canvas p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy text-white">
              <Users className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-navy">{roleLabel}</p>
              <span className="mt-0.5 inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                {roleKey}
              </span>
            </div>
          </div>
          <button
            onClick={async () => {
              try {
                await authClient.signOut();
              } finally {
                window.location.assign("/login");
              }
            }}
            className="btn-ghost w-full justify-between"
          >
            Keluar
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Konten utama */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Topbar */}
        <header className="flex items-center justify-between gap-4 px-4 py-4 md:px-8 md:py-5">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-navy-100 bg-white p-2 text-navy-700 shadow-soft hover:bg-canvas md:hidden"
              aria-label="Buka menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-xs text-navy-500">
                {tenantName}
                {activeItem ? ` / ${activeItem.label}` : ""}
              </p>
              <h1 className="truncate text-xl font-bold text-navy md:text-2xl">
                {activeItem?.label ?? "Beranda"}
              </h1>
            </div>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-navy-100 bg-white px-3 py-1.5 shadow-soft sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="text-xs font-semibold text-navy-700">Tenant aktif</span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 pb-8 md:px-8">{children}</main>
      </div>
    </div>
  );
}
