"use client";

import { ShellTenant } from "@/components/layout/ShellTenant";

export default function SuratLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ShellTenant
      tenantName="Nagari Ujicoba"
      tenantSlug="nagari-ujicoba"
      roleLabel="Sekretaris Desa"
      roleKey="SEKRETARIS"
    >
      <div className="space-y-6">{children}</div>
    </ShellTenant>
  );
}