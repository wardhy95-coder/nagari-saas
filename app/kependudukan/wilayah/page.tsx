import { headers } from "next/headers";
import { asc, eq } from "drizzle-orm";
import { withTenant } from "@/db/tenant";
import { subWilayah, rw, rt } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth-session";
import { hasPermission, PERMISSION, type Peran } from "@/lib/rbac";
import { WilayahManager, type WilayahTree } from "@/components/kependudukan/WilayahManager";

export const dynamic = "force-dynamic";

export default async function WilayahPage() {
  const headerStore = await headers();
  const tenantId = headerStore.get("x-tenant-id");

  if (!tenantId) {
    return (
      <div className="card-soft p-8 text-slate-600">
        <h2 className="mb-2 text-lg font-bold text-navy">Nagari tidak terdeteksi</h2>
        <p className="text-sm">Akses melalui subdomain nagari.</p>
      </div>
    );
  }

  const session = await getCurrentSession();
  const role = (session?.user as { role?: string } | undefined)?.role as Peran | undefined;
  const bolehHapus = hasPermission(role, PERMISSION.PENDUDUK_DELETE);

  const tree: WilayahTree = await withTenant(tenantId, async (tx) => {
    const [subs, rws, rts] = await Promise.all([
      tx.select().from(subWilayah).where(eq(subWilayah.tenantId, tenantId)).orderBy(asc(subWilayah.nama)),
      tx.select().from(rw).where(eq(rw.tenantId, tenantId)).orderBy(asc(rw.nomorRw)),
      tx.select().from(rt).where(eq(rt.tenantId, tenantId)).orderBy(asc(rt.nomorRt)),
    ]);
    return subs.map((s) => ({
      id: s.id,
      nama: s.nama,
      jenis: s.jenis as string,
      rw: rws
        .filter((w) => w.subWilayahId === s.id)
        .map((w) => ({
          id: w.id,
          nomorRw: w.nomorRw,
          rt: rts.filter((t) => t.rwId === w.id).map((t) => ({ id: t.id, nomorRt: t.nomorRt })),
        })),
    }));
  });

  return (
    <div className="space-y-6">
      <p className="text-slate-600">
        Atur susunan wilayah: jorong/dusun, RW, dan RT. Data ini dipakai di formulir dan filter penduduk.
      </p>
      <WilayahManager tree={tree} bolehHapus={bolehHapus} />
    </div>
  );
}
