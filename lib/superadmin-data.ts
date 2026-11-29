import { and, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db/index";
import { tenantDesa, penduduk, suratKeluar, pengguna, peran } from "@/db/schema";
import { withTenant } from "@/db/tenant";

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
  const tenants = await db
    .select({
      id: tenantDesa.id,
      nama: tenantDesa.nama,
      slug: tenantDesa.slugSubdomain,
      jenis: tenantDesa.jenisEntitas,
      aktif: tenantDesa.statusAktif,
    })
    .from(tenantDesa)
    .orderBy(desc(tenantDesa.createdAt));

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
