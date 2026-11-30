"use server";

import { and, count, eq } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { withTenant } from "@/db/tenant";
import { subWilayah, rw, rt, penduduk, keluarga, logAktivitas } from "@/db/schema";
import { requireAuth } from "@/lib/auth-session";
import { PERMISSION } from "@/lib/rbac";

export type ActionResult = { ok: boolean; message: string };

const nomor = z
  .string()
  .trim()
  .min(1, "Nomor wajib diisi")
  .max(10, "Nomor maksimal 10 karakter")
  .regex(/^[0-9A-Za-z]+$/, "Nomor hanya huruf dan angka");

function err(e: unknown): ActionResult {
  if (e instanceof z.ZodError) return { ok: false, message: e.issues[0]?.message ?? "Input tidak valid." };
  return { ok: false, message: e instanceof Error ? e.message : "Terjadi kesalahan." };
}

async function catat(
  tx: any,
  a: { tenantId: string; pengguna: { id: string }; role: string },
  tabel: string,
  targetId: string,
  nilai: Record<string, unknown>
) {
  await tx.insert(logAktivitas).values({
    tenantId: a.tenantId,
    userId: a.pengguna.id,
    actorRole: a.role,
    eventType: "UPDATE_PROFIL",
    targetTable: tabel,
    targetId,
    newValues: nilai,
  });
}

export async function tambahSubWilayah(input: unknown): Promise<ActionResult> {
  try {
    const a = await requireAuth(PERMISSION.PENDUDUK_UPDATE);
    const v = z
      .object({
        nama: z.string().trim().min(2, "Nama minimal 2 karakter").max(100),
        jenis: z.enum(["JORONG", "KORONG", "DUSUN"]),
      })
      .parse(input);

    await withTenant(a.tenantId, async (tx) => {
      const [ada] = await tx
        .select({ id: subWilayah.id })
        .from(subWilayah)
        .where(and(eq(subWilayah.tenantId, a.tenantId), eq(subWilayah.nama, v.nama)))
        .limit(1);
      if (ada) throw new Error("Nama wilayah sudah ada.");
      const [row] = await tx
        .insert(subWilayah)
        .values({ tenantId: a.tenantId, nama: v.nama, jenis: v.jenis })
        .returning();
      await catat(tx, a, "sub_wilayah", row.id, { aksi: "TAMBAH", nama: v.nama });
    });
    revalidatePath("/kependudukan/wilayah");
    return { ok: true, message: `${v.nama} ditambahkan.` };
  } catch (e) {
    return err(e);
  }
}

export async function tambahRw(input: unknown): Promise<ActionResult> {
  try {
    const a = await requireAuth(PERMISSION.PENDUDUK_UPDATE);
    const v = z.object({ subWilayahId: z.string().uuid(), nomorRw: nomor }).parse(input);

    await withTenant(a.tenantId, async (tx) => {
      const [induk] = await tx
        .select({ id: subWilayah.id })
        .from(subWilayah)
        .where(and(eq(subWilayah.id, v.subWilayahId), eq(subWilayah.tenantId, a.tenantId)))
        .limit(1);
      if (!induk) throw new Error("Wilayah induk tidak ditemukan.");
      const [ada] = await tx
        .select({ id: rw.id })
        .from(rw)
        .where(and(eq(rw.tenantId, a.tenantId), eq(rw.nomorRw, v.nomorRw)))
        .limit(1);
      if (ada) throw new Error(`RW ${v.nomorRw} sudah ada di nagari ini.`);
      const [row] = await tx
        .insert(rw)
        .values({ tenantId: a.tenantId, subWilayahId: v.subWilayahId, nomorRw: v.nomorRw })
        .returning();
      await catat(tx, a, "rw", row.id, { aksi: "TAMBAH", nomorRw: v.nomorRw });
    });
    revalidatePath("/kependudukan/wilayah");
    return { ok: true, message: `RW ${v.nomorRw} ditambahkan.` };
  } catch (e) {
    return err(e);
  }
}

export async function tambahRt(input: unknown): Promise<ActionResult> {
  try {
    const a = await requireAuth(PERMISSION.PENDUDUK_UPDATE);
    const v = z.object({ rwId: z.string().uuid(), nomorRt: nomor }).parse(input);

    await withTenant(a.tenantId, async (tx) => {
      const [induk] = await tx
        .select({ id: rw.id })
        .from(rw)
        .where(and(eq(rw.id, v.rwId), eq(rw.tenantId, a.tenantId)))
        .limit(1);
      if (!induk) throw new Error("RW tidak ditemukan.");
      const [ada] = await tx
        .select({ id: rt.id })
        .from(rt)
        .where(and(eq(rt.tenantId, a.tenantId), eq(rt.rwId, v.rwId), eq(rt.nomorRt, v.nomorRt)))
        .limit(1);
      if (ada) throw new Error(`RT ${v.nomorRt} sudah ada di RW ini.`);
      const [row] = await tx
        .insert(rt)
        .values({ tenantId: a.tenantId, rwId: v.rwId, nomorRt: v.nomorRt })
        .returning();
      await catat(tx, a, "rt", row.id, { aksi: "TAMBAH", nomorRt: v.nomorRt });
    });
    revalidatePath("/kependudukan/wilayah");
    return { ok: true, message: `RT ${v.nomorRt} ditambahkan.` };
  } catch (e) {
    return err(e);
  }
}

/** Hapus hanya jika kosong: tanpa anak dan tanpa penduduk/keluarga terhubung. */
export async function hapusWilayah(jenis: "sub" | "rw" | "rt", id: string): Promise<ActionResult> {
  try {
    const a = await requireAuth(PERMISSION.PENDUDUK_DELETE);
    const wid = z.string().uuid().parse(id);
    if (!["sub", "rw", "rt"].includes(jenis)) return { ok: false, message: "Jenis tidak valid." };

    await withTenant(a.tenantId, async (tx) => {
      if (jenis === "sub") {
        const [r] = await tx.select({ n: count() }).from(rw).where(and(eq(rw.subWilayahId, wid), eq(rw.tenantId, a.tenantId)));
        const [p] = await tx.select({ n: count() }).from(penduduk).where(and(eq(penduduk.subWilayahId, wid), eq(penduduk.tenantId, a.tenantId)));
        const [k] = await tx.select({ n: count() }).from(keluarga).where(and(eq(keluarga.subWilayahId, wid), eq(keluarga.tenantId, a.tenantId)));
        if (Number(r.n) > 0) throw new Error("Masih ada RW di wilayah ini. Hapus RW dulu.");
        if (Number(p.n) + Number(k.n) > 0) throw new Error("Masih ada penduduk/keluarga di wilayah ini.");
        await tx.delete(subWilayah).where(and(eq(subWilayah.id, wid), eq(subWilayah.tenantId, a.tenantId)));
      } else if (jenis === "rw") {
        const [r] = await tx.select({ n: count() }).from(rt).where(and(eq(rt.rwId, wid), eq(rt.tenantId, a.tenantId)));
        const [p] = await tx.select({ n: count() }).from(penduduk).where(and(eq(penduduk.rwId, wid), eq(penduduk.tenantId, a.tenantId)));
        const [k] = await tx.select({ n: count() }).from(keluarga).where(and(eq(keluarga.rwId, wid), eq(keluarga.tenantId, a.tenantId)));
        if (Number(r.n) > 0) throw new Error("Masih ada RT di RW ini. Hapus RT dulu.");
        if (Number(p.n) + Number(k.n) > 0) throw new Error("Masih ada penduduk/keluarga di RW ini.");
        await tx.delete(rw).where(and(eq(rw.id, wid), eq(rw.tenantId, a.tenantId)));
      } else {
        const [p] = await tx.select({ n: count() }).from(penduduk).where(and(eq(penduduk.rtId, wid), eq(penduduk.tenantId, a.tenantId)));
        const [k] = await tx.select({ n: count() }).from(keluarga).where(and(eq(keluarga.rtId, wid), eq(keluarga.tenantId, a.tenantId)));
        if (Number(p.n) + Number(k.n) > 0) throw new Error("Masih ada penduduk/keluarga di RT ini.");
        await tx.delete(rt).where(and(eq(rt.id, wid), eq(rt.tenantId, a.tenantId)));
      }
      await catat(tx, a, jenis === "sub" ? "sub_wilayah" : jenis, wid, { aksi: "HAPUS" });
    });
    revalidatePath("/kependudukan/wilayah");
    return { ok: true, message: "Dihapus." };
  } catch (e) {
    return err(e);
  }
}

/** Ubah nama jorong/dusun, atau nomor RW/RT. Duplikat ditolak seperti saat tambah. */
export async function ubahWilayah(
  jenis: "sub" | "rw" | "rt",
  id: string,
  nilai: string
): Promise<ActionResult> {
  try {
    const a = await requireAuth(PERMISSION.PENDUDUK_UPDATE);
    const wid = z.string().uuid().parse(id);
    if (!["sub", "rw", "rt"].includes(jenis)) return { ok: false, message: "Jenis tidak valid." };

    await withTenant(a.tenantId, async (tx) => {
      if (jenis === "sub") {
        const nama = z.string().trim().min(2, "Nama minimal 2 karakter").max(100).parse(nilai);
        const [ada] = await tx
          .select({ id: subWilayah.id })
          .from(subWilayah)
          .where(and(eq(subWilayah.tenantId, a.tenantId), eq(subWilayah.nama, nama)))
          .limit(1);
        if (ada && ada.id !== wid) throw new Error("Nama wilayah sudah ada.");
        const hasil = await tx
          .update(subWilayah)
          .set({ nama, updatedAt: new Date() })
          .where(and(eq(subWilayah.id, wid), eq(subWilayah.tenantId, a.tenantId)))
          .returning({ id: subWilayah.id });
        if (hasil.length === 0) throw new Error("Wilayah tidak ditemukan.");
      } else if (jenis === "rw") {
        const no = nomor.parse(nilai);
        const [ada] = await tx
          .select({ id: rw.id })
          .from(rw)
          .where(and(eq(rw.tenantId, a.tenantId), eq(rw.nomorRw, no)))
          .limit(1);
        if (ada && ada.id !== wid) throw new Error(`RW ${no} sudah ada di nagari ini.`);
        const hasil = await tx
          .update(rw)
          .set({ nomorRw: no, updatedAt: new Date() })
          .where(and(eq(rw.id, wid), eq(rw.tenantId, a.tenantId)))
          .returning({ id: rw.id });
        if (hasil.length === 0) throw new Error("RW tidak ditemukan.");
      } else {
        const no = nomor.parse(nilai);
        const [cur] = await tx
          .select({ rwId: rt.rwId })
          .from(rt)
          .where(and(eq(rt.id, wid), eq(rt.tenantId, a.tenantId)))
          .limit(1);
        if (!cur) throw new Error("RT tidak ditemukan.");
        const [ada] = await tx
          .select({ id: rt.id })
          .from(rt)
          .where(and(eq(rt.tenantId, a.tenantId), eq(rt.rwId, cur.rwId), eq(rt.nomorRt, no)))
          .limit(1);
        if (ada && ada.id !== wid) throw new Error(`RT ${no} sudah ada di RW ini.`);
        await tx
          .update(rt)
          .set({ nomorRt: no, updatedAt: new Date() })
          .where(and(eq(rt.id, wid), eq(rt.tenantId, a.tenantId)));
      }
      await catat(tx, a, jenis === "sub" ? "sub_wilayah" : jenis, wid, { aksi: "UBAH", nilai });
    });
    revalidatePath("/kependudukan/wilayah");
    return { ok: true, message: "Diperbarui." };
  } catch (e) {
    return err(e);
  }
}
