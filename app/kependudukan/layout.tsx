import { redirect } from "next/navigation";
import { ShellTenant } from "@/components/layout/ShellTenant";
import { getShellInfo } from "@/lib/shell-info";

export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const info = await getShellInfo();
  if (!info) redirect("/login");

  return (
    <ShellTenant
      tenantName={info.tenantName}
      tenantSlug={info.tenantSlug}
      roleLabel={info.roleLabel}
      roleKey={info.roleKey}
    >
      <div className="space-y-6">{children}</div>
    </ShellTenant>
  );
}
