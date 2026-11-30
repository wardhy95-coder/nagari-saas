"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/db/index";
import { withTenant } from "@/db/tenant";
import { provinsi, kabupatenKota, kecamatan } from "@/db/schema/wilayah";
import { tenantDesa, jenisSurat, counterSurat, logAktivitas } from "@/db/schema";
import { requireAuth } from "@/lib/auth-session";
import { PERMISSION } from "@/lib/rbac";
import { UWC_JENIS_SURAT } from "@/lib/seed/data/uwc";
import { setTenantCache, delTenantCache } from "@/lib/tenant-cache";

export type ActionResult = { ok: boolean; message: string };

const PLATFORM_SLUG = process.env.PLATFORM_TENANT_SLUG || "platform";
const RESERVED = new Set(["www", "api", "admin", "app", "localhost", PLATFORM_SLUG]);

const LABEL_DEFAULT: Record<string, Record<string, string>> = {
  NAGARI: { entitas: "Nagari", kepala: "Wali Nagari", sekretaris: "Sekretaris Nagari", sub_wilayah: "Jorong", kepala_sub_wilayah: "Wali Jorong", atribut_lokal: "Suku" },
  DESA: { entitas: "Desa", kepala: "Kepala Desa", sekretaris: "Sekretaris Desa", sub_wilayah: "Dusun", kepala_sub_wilayah: "Kepala Dusun", atribut_lokal: "Suku" },
  KELURAHAN: { entitas: "Kelurahan", kepala: "Lurah", sekretaris: "Sekretaris Lurah", sub_wilayah: "RW", kepala_sub_wilayah: "Ketua RW", atribut_lokal: "Suku" },
  KAMPUNG: { entitas: "Kampung", kepala: "Kepala Kampung", sekretaris: "Sekretaris Kampung", sub_wilayah: "RK", kepala_sub_wilayah: "Ketua RK", atribut_lokal: "Suku" },
};

const buatSchema = z.object({
  nama: z.string().trim().min(3, "Nama minimal 3 karakter").max(255),
  jenisEntitas: z.enum(["NAGARI", "DESA", "KELURAHAN", "KAMPUNG"]),
  kodeKemendagri: z.string().trim().regex(/^\d{10}$/, "Kode Kemendagri harus 10 digit angka"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug hanya huruf kecil, angka, dan tanda hubung")
    .min(3, "Slug minimal 3 karakter")
    .max(60),
  kecamatanId: z.string().uuid().nullish().or(z.literal("").transform(() => null)),
});

async function guard() {
  const auth = await requireAuth(PERMISSION.USER_CREATE);
  if (!auth.isSuperAdmin) throw new Error("FORBIDDEN: Hanya pengawas yang boleh mengelola nagari.");
  return auth;
}

function err(e: unknown): ActionResult {
  if (e instanceof z.ZodError) return { ok: false, message: e.issues[0]?.message ?? "Input tidak valid." };
  return { ok: false, message: e instanceof Error ? e.message : "Terjadi kesalahan." };
}

export async function buatNagari(input: unknown): Promise<ActionResult> {
  try {
    const actor = await guard();
    const v = buatSchema.parse(input);
    if (RESERVED.has(v.slug)) return { ok: false, message: "Slug tidak boleh dipakai." };

    const [dupe] = await db
      .select({ id: tenantDesa.id })
      .from(tenantDesa)
      .where(eq(tenantDesa.slugSubdomain, v.slug))
      .limit(1);
    if (dupe) return { ok: false, message: "Slug sudah dipakai nagari lain." };
    const [dupeKode] = await db
      .select({ id: tenantDesa.id })
      .from(tenantDesa)
      .where(eq(tenantDesa.kodeKemendagri, v.kodeKemendagri))
      .limit(1);
    if (dupeKode) return { ok: false, message: "Kode Kemendagri sudah terdaftar." };

    if (v.kecamatanId) {
      const [kec] = await db.select({ id: kecamatan.id }).from(kecamatan).where(eq(kecamatan.id, v.kecamatanId)).limit(1);
      if (!kec) return { ok: false, message: "Kecamatan tidak ditemukan." };
    }

    const [t] = await db
      .insert(tenantDesa)
      .values({
        kecamatanId: v.kecamatanId ?? null,
        kodeKemendagri: v.kodeKemendagri,
        jenisEntitas: v.jenisEntitas,
        nama: v.nama,
        slugSubdomain: v.slug,
        customLabels: LABEL_DEFAULT[v.jenisEntitas],
        metodeTtdDefault: "MANUAL_BASAH",
        konfigurasiTtd: {},
        statusAktif: true,
      })
      .returning();

    const tahun = new Date().getFullYear();
    await withTenant(t.id, async (tx) => {
      for (const js of UWC_JENIS_SURAT) {
        await tx.insert(jenisSurat).values({
          tenantId: t.id,
          kodeKlasifikasi: js.kodeKlasifikasi,
          nama: js.nama,
          formatNomor: js.formatNomor,
          syaratDokumen: js.syaratDokumen,
        });
        await tx.insert(counterSurat).values({
          tenantId: t.id,
          kodeKlasifikasi: js.kodeKlasifikasi,
          tahun,
          counter: 0,
        });
      }
      await tx.insert(logAktivitas).values({
        tenantId: t.id,
        userId: actor.pengguna.id,
        actorRole: actor.role,
        eventType: "UPDATE_PROFIL",
        targetTable: "tenant_desa",
        targetId: t.id,
        newValues: { aksi: "BUAT_NAGARI", slug: v.slug },
      });
    });

    const cacheOk = await setTenantCache(v.slug, t.id);
    revalidatePath("/superadmin/nagari");
    revalidatePath("/superadmin");
    return {
      ok: true,
      message: cacheOk
        ? `Nagari ${v.nama} dibuat dengan jenis surat bawaan.`
        : `Nagari ${v.nama} dibuat, tetapi cache Redis gagal diisi. Subdomain belum bisa dipakai sampai cache terisi.`,
    };
  } catch (e) {
    return err(e);
  }
}

export async function ubahNama(id: string, nama: string): Promise<ActionResult> {
  try {
    const actor = await guard();
    const n = z.string().trim().min(3, "Nama minimal 3 karakter").max(255).parse(nama);
    const tid = z.string().uuid().parse(id);
    const [t] = await db.select().from(tenantDesa).where(eq(tenantDesa.id, tid)).limit(1);
    if (!t || t.slugSubdomain === PLATFORM_SLUG) return { ok: false, message: "Nagari tidak ditemukan." };

    await db.update(tenantDesa).set({ nama: n, updatedAt: new Date() }).where(eq(tenantDesa.id, tid));
    await withTenant(tid, async (tx) => {
      await tx.insert(logAktivitas).values({
        tenantId: tid,
        userId: actor.pengguna.id,
        actorRole: actor.role,
        eventType: "UPDATE_PROFIL",
        targetTable: "tenant_desa",
        targetId: tid,
        newValues: { aksi: "UBAH_NAMA_NAGARI", nama: n },
      });
    });
    revalidatePath("/superadmin/nagari");
    revalidatePath("/superadmin");
    return { ok: true, message: "Nama diperbarui." };
  } catch (e) {
    return err(e);
  }
}

export async function ubahStatusNagari(id: string, aktif: boolean): Promise<ActionResult> {
  try {
    const actor = await guard();
    const tid = z.string().uuid().parse(id);
    const [t] = await db.select().from(tenantDesa).where(eq(tenantDesa.id, tid)).limit(1);
    if (!t || t.slugSubdomain === PLATFORM_SLUG) return { ok: false, message: "Nagari tidak ditemukan." };

    await db
      .update(tenantDesa)
      .set({ statusAktif: aktif, updatedAt: new Date() })
      .where(and(eq(tenantDesa.id, tid)));
    await withTenant(tid, async (tx) => {
      await tx.insert(logAktivitas).values({
        tenantId: tid,
        userId: actor.pengguna.id,
        actorRole: actor.role,
        eventType: "UPDATE_PROFIL",
        targetTable: "tenant_desa",
        targetId: tid,
        newValues: { aksi: aktif ? "AKTIFKAN_NAGARI" : "NONAKTIFKAN_NAGARI", slug: t.slugSubdomain },
      });
    });

    // Nonaktif = hapus cache agar subdomain tidak lagi dikenali middleware.
    const cacheOk = aktif
      ? await setTenantCache(t.slugSubdomain, tid)
      : await delTenantCache(t.slugSubdomain);

    revalidatePath("/superadmin/nagari");
    revalidatePath("/superadmin");
    return {
      ok: true,
      message:
        (aktif ? "Nagari diaktifkan." : "Nagari dinonaktifkan.") +
        (cacheOk ? "" : " Cache Redis gagal diperbarui; perubahan belum berlaku di subdomain."),
    };
  } catch (e) {
    return err(e);
  }
}

export async function ubahWilayahNagari(id: string, kecamatanId: string | null): Promise<ActionResult> {
  try {
    const actor = await guard();
    const tid = z.string().uuid().parse(id);
    const kid = z.string().uuid().nullable().parse(kecamatanId || null);
    const [t] = await db.select().from(tenantDesa).where(eq(tenantDesa.id, tid)).limit(1);
    if (!t || t.slugSubdomain === PLATFORM_SLUG) return { ok: false, message: "Nagari tidak ditemukan." };
    if (kid) {
      const [kec] = await db.select({ id: kecamatan.id }).from(kecamatan).where(eq(kecamatan.id, kid)).limit(1);
      if (!kec) return { ok: false, message: "Kecamatan tidak ditemukan." };
    }
    await db.update(tenantDesa).set({ kecamatanId: kid, updatedAt: new Date() }).where(eq(tenantDesa.id, tid));
    await withTenant(tid, async (tx) => {
      await tx.insert(logAktivitas).values({
        tenantId: tid,
        userId: actor.pengguna.id,
        actorRole: actor.role,
        eventType: "UPDATE_PROFIL",
        targetTable: "tenant_desa",
        targetId: tid,
        newValues: { aksi: "UBAH_WILAYAH_NAGARI", kecamatanId: kid },
      });
    });
    revalidatePath("/superadmin/nagari");
    revalidatePath("/superadmin/pengguna");
    return { ok: true, message: "Wilayah diperbarui." };
  } catch (e) {
    return err(e);
  }
}

const masterSchema = z.object({
  level: z.enum(["provinsi", "kabupaten", "kecamatan"]),
  parentId: z.string().uuid().nullish().or(z.literal("").transform(() => null)),
  kode: z.string().trim().regex(/^\d+$/, "Kode hanya angka").max(6),
  nama: z.string().trim().min(3, "Nama minimal 3 karakter").max(100),
});

/** Tambah master wilayah (provinsi / kabupaten-kota / kecamatan). Kode mengikuti Kemendagri. */
export async function tambahWilayahMaster(input: unknown): Promise<ActionResult> {
  try {
    await guard();
    const v = masterSchema.parse(input);
    if (v.level === "provinsi") {
      if (v.kode.length !== 2) return { ok: false, message: "Kode provinsi 2 digit." };
      const [d] = await db.select({ id: provinsi.id }).from(provinsi).where(eq(provinsi.kodeProvinsi, v.kode)).limit(1);
      if (d) return { ok: false, message: "Kode provinsi sudah ada." };
      await db.insert(provinsi).values({ kodeProvinsi: v.kode, nama: v.nama });
    } else if (v.level === "kabupaten") {
      if (!v.parentId) return { ok: false, message: "Pilih provinsi dulu." };
      if (v.kode.length !== 4) return { ok: false, message: "Kode kabupaten/kota 4 digit." };
      await db.insert(kabupatenKota).values({ provinsiId: v.parentId, kodeKabupatenKota: v.kode, nama: v.nama });
    } else {
      if (!v.parentId) return { ok: false, message: "Pilih kabupaten/kota dulu." };
      if (v.kode.length !== 6) return { ok: false, message: "Kode kecamatan 6 digit." };
      await db.insert(kecamatan).values({ kabupatenKotaId: v.parentId, kodeKecamatan: v.kode, nama: v.nama });
    }
    revalidatePath("/superadmin/nagari");
    return { ok: true, message: `${v.nama} ditambahkan.` };
  } catch (e) {
    return err(e);
  }
}
