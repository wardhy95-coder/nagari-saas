import { and, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db/index";
import { tenantDesa, penduduk, suratKeluar, pengguna, peran, logAktivitas } from "@/db/schema";
import { provinsi, kabupatenKota, kecamatan } from "@/db/schema/wilayah";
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

export type FilterPengguna = {
  provinsi?: string;
  kabupaten?: string;
  kecamatan?: string;
  nagari?: string;
  peran?: string;
  q?: string;
  page?: number;
};

export type OpsiWilayah = { id: string; nama: string; parent?: string };
export const PAGE_SIZE_PENGGUNA = 20;

/** Daftar pengguna (terfilter wilayah/nagari/peran/cari, berhalaman) + opsi filter. */
export async function getPenggunaData(f: FilterPengguna = {}) {
  const tenants = await db
    .select({
      id: tenantDesa.id,
      nama: tenantDesa.nama,
      slug: tenantDesa.slugSubdomain,
      kecId: kecamatan.id,
      kecNama: kecamatan.nama,
      kabId: kabupatenKota.id,
      kabNama: kabupatenKota.nama,
      provId: provinsi.id,
      provNama: provinsi.nama,
    })
    .from(tenantDesa)
    .leftJoin(kecamatan, eq(tenantDesa.kecamatanId, kecamatan.id))
    .leftJoin(kabupatenKota, eq(kecamatan.kabupatenKotaId, kabupatenKota.id))
    .leftJoin(provinsi, eq(kabupatenKota.provinsiId, provinsi.id))
    .orderBy(tenantDesa.nama);

  const nagariList = tenants.filter((t) => t.slug !== PLATFORM_SLUG);

  const uniq = (arr: OpsiWilayah[]) =>
    Array.from(new Map(arr.map((o) => [o.id, o])).values()).sort((a, b) =>
      a.nama.localeCompare(b.nama)
    );
  const opsi = {
    provinsi: uniq(nagariList.filter((t) => t.provId).map((t) => ({ id: t.provId!, nama: t.provNama! }))),
    kabupaten: uniq(
      nagariList.filter((t) => t.kabId).map((t) => ({ id: t.kabId!, nama: t.kabNama!, parent: t.provId! }))
    ),
    kecamatan: uniq(
      nagariList.filter((t) => t.kecId).map((t) => ({ id: t.kecId!, nama: t.kecNama!, parent: t.kabId! }))
    ),
    nagari: nagariList.map((t) => ({
      id: t.id,
      nama: t.nama,
      prov: t.provId ?? "",
      kab: t.kabId ?? "",
      kec: t.kecId ?? "",
    })),
  };

  const target = tenants.filter((t) => {
    if (f.nagari) return t.id === f.nagari;
    if (f.kecamatan) return t.kecId === f.kecamatan;
    if (f.kabupaten) return t.kabId === f.kabupaten;
    if (f.provinsi) return t.provId === f.provinsi;
    return true;
  });

  const q = f.q?.trim().toLowerCase() ?? "";
  const lists = await Promise.all(
    target.map((t) =>
      withTenant(t.id, async (tx) => {
        const conds = [eq(pengguna.tenantId, t.id), isNull(pengguna.deletedAt)];
        if (f.peran) conds.push(eq(peran.kode, f.peran));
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
          .where(and(...conds));
        return rows
          .filter((r) => !q || r.nama.toLowerCase().includes(q) || r.email.toLowerCase().includes(q))
          .map((r): PenggunaRow => ({ ...r, tenantId: t.id, nagari: t.nama }));
      })
    )
  );

  const semua = lists.flat();
  const total = semua.length;
  const halamanMax = Math.max(1, Math.ceil(total / PAGE_SIZE_PENGGUNA));
  const page = Math.min(Math.max(1, f.page ?? 1), halamanMax);
  const rows = semua.slice((page - 1) * PAGE_SIZE_PENGGUNA, page * PAGE_SIZE_PENGGUNA);

  return {
    rows,
    total,
    page,
    halamanMax,
    opsi,
    nagari: nagariList.map((t) => ({ id: t.id, nama: t.nama })),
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
  kecamatanId: string | null;
  wilayah: string;
};

export type WilayahMaster = {
  provinsi: { id: string; nama: string }[];
  kabupaten: { id: string; nama: string; parent: string }[];
  kecamatan: { id: string; nama: string; parent: string }[];
};

/** Master wilayah (tabel global, tanpa RLS) untuk pilihan berantai. */
export async function getWilayahMaster(): Promise<WilayahMaster> {
  const [p, k, c] = await Promise.all([
    db.select({ id: provinsi.id, nama: provinsi.nama }).from(provinsi).orderBy(provinsi.nama),
    db
      .select({ id: kabupatenKota.id, nama: kabupatenKota.nama, parent: kabupatenKota.provinsiId })
      .from(kabupatenKota)
      .orderBy(kabupatenKota.nama),
    db
      .select({ id: kecamatan.id, nama: kecamatan.nama, parent: kecamatan.kabupatenKotaId })
      .from(kecamatan)
      .orderBy(kecamatan.nama),
  ]);
  return { provinsi: p, kabupaten: k, kecamatan: c };
}

export async function getNagariAdminList(): Promise<NagariAdminRow[]> {
  const rows = await db
    .select({
      id: tenantDesa.id,
      nama: tenantDesa.nama,
      slug: tenantDesa.slugSubdomain,
      kode: tenantDesa.kodeKemendagri,
      jenis: tenantDesa.jenisEntitas,
      aktif: tenantDesa.statusAktif,
      kecamatanId: tenantDesa.kecamatanId,
      kecNama: kecamatan.nama,
      kabNama: kabupatenKota.nama,
      provNama: provinsi.nama,
    })
    .from(tenantDesa)
    .leftJoin(kecamatan, eq(tenantDesa.kecamatanId, kecamatan.id))
    .leftJoin(kabupatenKota, eq(kecamatan.kabupatenKotaId, kabupatenKota.id))
    .leftJoin(provinsi, eq(kabupatenKota.provinsiId, provinsi.id))
    .orderBy(tenantDesa.nama);
  return rows
    .filter((r) => r.slug !== PLATFORM_SLUG_NAGARI)
    .map(({ kecNama, kabNama, provNama, ...r }) => ({
      ...r,
      jenis: r.jenis as string,
      wilayah: kecNama ? `${kecNama}, ${kabNama}, ${provNama}` : "",
    }));
}
