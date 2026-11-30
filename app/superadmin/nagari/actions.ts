"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/db/index";
import { withTenant } from "@/db/tenant";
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

    const [t] = await db
      .insert(tenantDesa)
      .values({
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
