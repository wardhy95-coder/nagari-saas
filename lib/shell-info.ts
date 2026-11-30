import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db/index";
import { pengguna, peran, tenantDesa } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth-session";

export type ShellInfo = {
  tenantName: string;
  tenantSlug: string;
  roleLabel: string;
  roleKey: string;
};

/**
 * Data untuk sidebar/topbar dari sesi login.
 * Nagari diambil dari subdomain (x-tenant-id) bila ada, jika tidak dari akun.
 * Mengembalikan null bila belum login atau akun tidak aktif.
 */
export async function getShellInfo(): Promise<ShellInfo | null> {
  const session = await getCurrentSession();
  if (!session?.user) return null;

  const [pg] = await db
    .select({
      tenantId: pengguna.tenantId,
      aktif: pengguna.isActive,
      roleLabel: peran.nama,
      roleKey: peran.kode,
    })
    .from(pengguna)
    .innerJoin(peran, eq(pengguna.peranId, peran.id))
    .where(eq(pengguna.authUserId, session.user.id))
    .limit(1);
  if (!pg || !pg.aktif) return null;

  const headerStore = await headers();
  const headerTenant = headerStore.get("x-tenant-id");
  const tenantId = headerTenant || pg.tenantId;

  const [t] = await db
    .select({ nama: tenantDesa.nama, slug: tenantDesa.slugSubdomain })
    .from(tenantDesa)
    .where(eq(tenantDesa.id, tenantId))
    .limit(1);

  return {
    tenantName: t?.nama ?? "-",
    tenantSlug: t?.slug ?? "-",
    roleLabel: pg.roleLabel,
    roleKey: pg.roleKey,
  };
}
