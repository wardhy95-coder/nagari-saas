"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/db/index";
import { withTenant } from "@/db/tenant";
import { pengguna, logAktivitas } from "@/db/schema";
import { user as authUser } from "@/db/schema/auth-schema";
import { requireSession } from "@/lib/auth-session";

export type ActionResult = { ok: boolean; message: string };

/** Ubah nama tampilan milik sendiri (tabel user Better Auth + pengguna aplikasi). */
export async function ubahNamaSendiri(nama: string): Promise<ActionResult> {
  try {
    const n = z.string().trim().min(2, "Nama minimal 2 karakter").max(255).parse(nama);
    const session = await requireSession();
    const uid = session.user.id;

    const [pg] = await db.select().from(pengguna).where(eq(pengguna.authUserId, uid)).limit(1);
    if (!pg || !pg.isActive) return { ok: false, message: "Akun tidak ditemukan atau tidak aktif." };

    await db.update(authUser).set({ name: n, updatedAt: new Date() }).where(eq(authUser.id, uid));
    await withTenant(pg.tenantId, async (tx) => {
      await tx
        .update(pengguna)
        .set({ namaLengkap: n, updatedAt: new Date() })
        .where(eq(pengguna.id, pg.id));
      await tx.insert(logAktivitas).values({
        tenantId: pg.tenantId,
        userId: pg.id,
        actorRole: ((session.user as { role?: string }).role ?? "UNKNOWN").slice(0, 100),
        eventType: "UPDATE_PROFIL",
        targetTable: "pengguna",
        targetId: pg.id,
        newValues: { aksi: "UBAH_NAMA_SENDIRI" },
      });
    });
    revalidatePath("/kependudukan/profil");
    return { ok: true, message: "Nama diperbarui." };
  } catch (e) {
    if (e instanceof z.ZodError) return { ok: false, message: e.issues[0]?.message ?? "Input tidak valid." };
    return { ok: false, message: e instanceof Error ? e.message : "Terjadi kesalahan." };
  }
}
