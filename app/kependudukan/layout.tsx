"use client";

import { ShellTenant } from "@/components/layout/ShellTenant";

export default function KependudukanLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ShellTenant
      tenantName="Nagari Ujicoba"
      tenantSlug="nagari-ujicoba"
      roleLabel="Operator Desa"
      roleKey="OPERATOR"
    >
      <div className="space-y-6">{children}</div>
    </ShellTenant>
  );
}