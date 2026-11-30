import { and, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db/index";
import { tenantDesa, penduduk, suratKeluar, pengguna, peran, logAktivitas } from "@/db/schema";
import { withTenant } from "@/db/tenant";

const PLATFORM_SLUG_NAGARI = process.env.PLATFORM_TENANT_SLUG || "platform";

export type NagariRow = {
  id: string;
  nama: string;
  slug: string;
  jenis: string;
  aktif: boolean;
  penduduk: number;
  pengguna: number;
  suratMenunggu: number;
};

/** Ringkasan semua nagari. Hitungan per nagari dijalankan dalam withTenant() agar RLS berlaku. */
export async function getSuperadminData() {
  const semua = await db
    .select({
      id: tenantDesa.id,
      nama: tenantDesa.nama,
      slug: tenantDesa.slugSubdomain,
      jenis: tenantDesa.jenisEntitas,
      aktif: tenantDesa.statusAktif,
    })
    .from(tenantDesa)
    .orderBy(desc(tenantDesa.createdAt));
  const tenants = semua.filter((t) => t.slug !== PLATFORM_SLUG_NAGARI);

  const rows: NagariRow[] = await Promise.all(
    tenants.map(async (t) =>
      withTenant(t.id, async (tx) => {
        const [p] = await tx
          .select({ n: count() })
          .from(penduduk)
          .where(
            and(
              eq(penduduk.tenantId, t.id),
              isNull(penduduk.deletedAt),
              eq(penduduk.statusHidup, "HIDUP")
            )
          );
        const [u] = await tx
          .select({ n: count() })
          .from(pengguna)
          .where(and(eq(pengguna.tenantId, t.id), eq(pengguna.isActive, true)));
        const [s] = await tx
          .select({ n: count() })
          .from(suratKeluar)
          .where(
            and(
              eq(suratKeluar.tenantId, t.id),
              isNull(suratKeluar.deletedAt),
              inArray(suratKeluar.status, ["MENUNGGU_PERIKSA", "MENUNGGU_TTD"])
            )
          );
        return {
          ...t,
          jenis: t.jenis as string,
          penduduk: Number(p?.n ?? 0),
          pengguna: Number(u?.n ?? 0),
          suratMenunggu: Number(s?.n ?? 0),
        };
      })
    )
  );

  return {
    rows,
    totalNagari: rows.length,
    nagariAktif: rows.filter((r) => r.aktif).length,
    totalPenduduk: rows.reduce((a, r) => a + r.penduduk, 0),
    totalPengguna: rows.reduce((a, r) => a + r.pengguna, 0),
    totalSurat: rows.reduce((a, r) => a + r.suratMenunggu, 0),
  };
}

export type PenggunaRow = {
  id: string;
  tenantId: string;
  nagari: string;
  nama: string;
  email: string;
  peran: string;
  aktif: boolean;
};

const PLATFORM_SLUG = process.env.PLATFORM_TENANT_SLUG || "platform";

/** Daftar pengguna semua nagari + pilihan nagari untuk formulir. */
export async function getPenggunaData() {
  const tenants = await db
    .select({ id: tenantDesa.id, nama: tenantDesa.nama, slug: tenantDesa.slugSubdomain })
    .from(tenantDesa)
    .orderBy(tenantDesa.nama);

  const lists = await Promise.all(
    tenants.map((t) =>
      withTenant(t.id, async (tx) => {
        const rows = await tx
          .select({
            id: pengguna.id,
            nama: pengguna.namaLengkap,
            email: pengguna.email,
            peran: peran.nama,
            aktif: pengguna.isActive,
          })
          .from(pengguna)
          .innerJoin(peran, eq(pengguna.peranId, peran.id))
          .where(and(eq(pengguna.tenantId, t.id), isNull(pengguna.deletedAt)));
        return rows.map(
          (r): PenggunaRow => ({ ...r, tenantId: t.id, nagari: t.nama })
        );
      })
    )
  );

  return {
    rows: lists.flat(),
    nagari: tenants
      .filter((t) => t.slug !== PLATFORM_SLUG)
      .map((t) => ({ id: t.id, nama: t.nama })),
  };
}

export type AuditRow = {
  id: string;
  nagari: string;
  eventType: string;
  actorRole: string;
  targetTable: string | null;
  createdAt: Date;
};

/** Log aktivitas lintas nagari (terbaru dulu). Filter opsional per nagari. */
export async function getAuditData(opts: { tenantId?: string; event?: string; limit?: number }) {
  const limit = Math.min(Math.max(opts.limit ?? 100, 1), 500);
  const all = await db
    .select({ id: tenantDesa.id, nama: tenantDesa.nama })
    .from(tenantDesa)
    .orderBy(tenantDesa.nama);
  const targets = opts.tenantId ? all.filter((t) => t.id === opts.tenantId) : all;

  const lists = await Promise.all(
    targets.map((t) =>
      withTenant(t.id, async (tx) => {
        const conds = [eq(logAktivitas.tenantId, t.id)];
        if (opts.event) conds.push(eq(logAktivitas.eventType, opts.event as any));
        const rows = await tx
          .select({
            id: logAktivitas.id,
            eventType: logAktivitas.eventType,
            actorRole: logAktivitas.actorRole,
            targetTable: logAktivitas.targetTable,
            createdAt: logAktivitas.createdAt,
          })
          .from(logAktivitas)
          .where(and(...conds))
          .orderBy(desc(logAktivitas.createdAt))
          .limit(limit);
        return rows.map((r): AuditRow => ({ ...r, eventType: r.eventType as string, nagari: t.nama }));
      })
    )
  );

  return {
    nagari: all,
    rows: lists
      .flat()
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit),
  };
}

export type NagariAdminRow = {
  id: string;
  nama: string;
  slug: string;
  kode: string;
  jenis: string;
  aktif: boolean;
};

export async function getNagariAdminList(): Promise<NagariAdminRow[]> {
  const rows = await db
    .select({
      id: tenantDesa.id,
      nama: tenantDesa.nama,
      slug: tenantDesa.slugSubdomain,
      kode: tenantDesa.kodeKemendagri,
      jenis: tenantDesa.jenisEntitas,
      aktif: tenantDesa.statusAktif,
    })
    .from(tenantDesa)
    .orderBy(tenantDesa.nama);
  return rows
    .filter((r) => r.slug !== PLATFORM_SLUG_NAGARI)
    .map((r) => ({ ...r, jenis: r.jenis as string }));
}
