"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { hashPassword } from "better-auth/crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/db/index";
import { withTenant } from "@/db/tenant";
import { tenantDesa, peran, izin, pengguna, logAktivitas } from "@/db/schema";
import {
  user as authUser,
  account as authAccount,
  session as authSession,
} from "@/db/schema/auth-schema";
import { requireAuth } from "@/lib/auth-session";
import { PERMISSION, ROLE_PERMISSIONS, PERAN_INTERNAL, type Peran } from "@/lib/rbac";

export type ActionResult = { ok: boolean; message: string };

const NAMA_PERAN: Record<string, string> = {
  WALI_NAGARI: "Wali Nagari",
  SEKRETARIS: "Sekretaris",
  KAUR: "Kaur",
  KEPALA_JORONG: "Kepala Jorong",
  OPERATOR: "Operator",
};

const createSchema = z.object({
  nama: z.string().trim().min(2, "Nama minimal 2 karakter").max(255),
  email: z.string().trim().toLowerCase().email("Email tidak valid"),
  password: z.string().min(8, "Kata sandi minimal 8 karakter").max(128),
  tenantId: z.string().uuid("Nagari tidak valid"),
  peran: z.enum(Object.values(PERAN_INTERNAL) as [string, ...string[]]),
});

/** Hanya superadmin yang boleh memakai aksi di file ini. */
async function guard() {
  const auth = await requireAuth(PERMISSION.USER_CREATE);
  if (!auth.isSuperAdmin) {
    throw new Error("FORBIDDEN: Hanya pengawas yang boleh mengelola pengguna.");
  }
  return auth;
}

function pesanError(e: unknown): ActionResult {
  const msg = e instanceof Error ? e.message : "Terjadi kesalahan.";
  return { ok: false, message: msg };
}

export async function buatPengguna(input: unknown): Promise<ActionResult> {
  try {
    const actor = await guard();
    const v = createSchema.parse(input);

    const [tenant] = await db
      .select({ id: tenantDesa.id })
      .from(tenantDesa)
      .where(eq(tenantDesa.id, v.tenantId))
      .limit(1);
    if (!tenant) return { ok: false, message: "Nagari tidak ditemukan." };

    const [adaAuth] = await db
      .select({ id: authUser.id })
      .from(authUser)
      .where(eq(authUser.email, v.email))
      .limit(1);
    if (adaAuth) {
      return {
        ok: false,
        message: "Email sudah terdaftar. Gunakan 'Reset sandi' pada daftar pengguna.",
      };
    }

    const hash = await hashPassword(v.password);

    await withTenant(v.tenantId, async (tx) => {
      // Peran per nagari: buat bila belum ada, lengkap dengan izinnya.
      let [p] = await tx
        .select()
        .from(peran)
        .where(and(eq(peran.tenantId, v.tenantId), eq(peran.kode, v.peran)))
        .limit(1);
      if (!p) {
        [p] = await tx
          .insert(peran)
          .values({
            tenantId: v.tenantId,
            nama: NAMA_PERAN[v.peran] ?? v.peran,
            kode: v.peran,
            jenis: v.peran as any,
          })
          .returning();
        for (const perm of ROLE_PERMISSIONS[v.peran as Peran] ?? []) {
          const [resource, action] = perm.split(":");
          await tx
            .insert(izin)
            .values({ peranId: p.id, resource, action })
            .onConflictDoNothing();
        }
      }

      const [u] = await db
        .insert(authUser)
        .values({
          email: v.email,
          emailVerified: true,
          name: v.nama,
          role: v.peran,
          tenantId: v.tenantId,
        })
        .returning();

      await db.insert(authAccount).values({
        accountId: u.id,
        providerId: "credential",
        userId: u.id,
        password: hash,
      });

      const [pg] = await tx
        .insert(pengguna)
        .values({
          tenantId: v.tenantId,
          authUserId: u.id,
          email: v.email,
          namaLengkap: v.nama,
          peranId: p.id,
          isActive: true,
        })
        .returning();

      await tx.insert(logAktivitas).values({
        tenantId: v.tenantId,
        userId: actor.pengguna.id,
        actorRole: actor.role,
        eventType: "UPDATE_PROFIL",
        targetTable: "pengguna",
        targetId: pg.id,
        newValues: { aksi: "BUAT_PENGGUNA", email: v.email, peran: v.peran },
      });
    });

    revalidatePath("/superadmin/pengguna");
    return { ok: true, message: `Pengguna ${v.email} dibuat.` };
  } catch (e) {
    if (e instanceof z.ZodError) return { ok: false, message: e.issues[0]?.message ?? "Input tidak valid." };
    return pesanError(e);
  }
}

const idSchema = z.object({ tenantId: z.string().uuid(), penggunaId: z.string().uuid() });

async function ambilPengguna(tenantId: string, penggunaId: string) {
  return await withTenant(tenantId, async (tx) => {
    const [row] = await tx
      .select({
        id: pengguna.id,
        authUserId: pengguna.authUserId,
        email: pengguna.email,
        kode: peran.kode,
      })
      .from(pengguna)
      .innerJoin(peran, eq(pengguna.peranId, peran.id))
      .where(and(eq(pengguna.id, penggunaId), eq(pengguna.tenantId, tenantId)))
      .limit(1);
    return row;
  });
}

export async function resetSandi(input: unknown, passwordBaru: string): Promise<ActionResult> {
  try {
    const actor = await guard();
    const { tenantId, penggunaId } = idSchema.parse(input);
    if (typeof passwordBaru !== "string" || passwordBaru.length < 8 || passwordBaru.length > 128) {
      return { ok: false, message: "Kata sandi minimal 8 karakter." };
    }
    const row = await ambilPengguna(tenantId, penggunaId);
    if (!row?.authUserId) return { ok: false, message: "Pengguna tidak ditemukan." };

    const hash = await hashPassword(passwordBaru);

    // Sinkronkan juga role/tenant di tabel user dan perbaiki akun lama (providerId/accountId).
    await db
      .update(authUser)
      .set({ role: row.kode, tenantId, emailVerified: true, updatedAt: new Date() })
      .where(eq(authUser.id, row.authUserId));

    const [acc] = await db
      .select({ id: authAccount.id })
      .from(authAccount)
      .where(eq(authAccount.userId, row.authUserId))
      .limit(1);
    if (acc) {
      await db
        .update(authAccount)
        .set({
          password: hash,
          providerId: "credential",
          accountId: row.authUserId,
          updatedAt: new Date(),
        })
        .where(eq(authAccount.id, acc.id));
    } else {
      await db.insert(authAccount).values({
        accountId: row.authUserId,
        providerId: "credential",
        userId: row.authUserId,
        password: hash,
      });
    }
    await db.delete(authSession).where(eq(authSession.userId, row.authUserId));

    await withTenant(tenantId, async (tx) => {
      await tx.insert(logAktivitas).values({
        tenantId,
        userId: actor.pengguna.id,
        actorRole: actor.role,
        eventType: "UPDATE_PROFIL",
        targetTable: "pengguna",
        targetId: row.id,
        newValues: { aksi: "RESET_SANDI", email: row.email },
      });
    });

    revalidatePath("/superadmin/pengguna");
    return { ok: true, message: `Kata sandi ${row.email} diganti.` };
  } catch (e) {
    if (e instanceof z.ZodError) return { ok: false, message: "Input tidak valid." };
    return pesanError(e);
  }
}

export async function ubahStatus(input: unknown, aktif: boolean): Promise<ActionResult> {
  try {
    const actor = await guard();
    const { tenantId, penggunaId } = idSchema.parse(input);
    const row = await ambilPengguna(tenantId, penggunaId);
    if (!row) return { ok: false, message: "Pengguna tidak ditemukan." };
    if (row.id === actor.pengguna.id) {
      return { ok: false, message: "Akun sendiri tidak boleh dinonaktifkan." };
    }

    await withTenant(tenantId, async (tx) => {
      await tx
        .update(pengguna)
        .set({ isActive: aktif, updatedAt: new Date() })
        .where(and(eq(pengguna.id, row.id), eq(pengguna.tenantId, tenantId)));
      await tx.insert(logAktivitas).values({
        tenantId,
        userId: actor.pengguna.id,
        actorRole: actor.role,
        eventType: "UPDATE_PROFIL",
        targetTable: "pengguna",
        targetId: row.id,
        newValues: { aksi: aktif ? "AKTIFKAN" : "NONAKTIFKAN", email: row.email },
      });
    });
    if (!aktif && row.authUserId) {
      await db.delete(authSession).where(eq(authSession.userId, row.authUserId));
    }

    revalidatePath("/superadmin/pengguna");
    return { ok: true, message: aktif ? "Pengguna diaktifkan." : "Pengguna dinonaktifkan." };
  } catch (e) {
    if (e instanceof z.ZodError) return { ok: false, message: "Input tidak valid." };
    return pesanError(e);
  }
}
