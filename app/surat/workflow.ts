"use server";

import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { withTenant } from "@/db/tenant";
import { suratKeluar, logAktivitas } from "@/db/schema";
import { requireAuth } from "@/lib/auth-session";
import { PERMISSION, type Permission } from "@/lib/rbac";

export type ActionResult = { ok: boolean; message: string };

type Status = "DRAFT" | "MENUNGGU_PERIKSA" | "MENUNGGU_TTD" | "SELESAI" | "DITOLAK";

/**
 * Alur: DRAFT -> MENUNGGU_PERIKSA -> MENUNGGU_TTD -> SELESAI (approveSurat)
 * Penolakan dari MENUNGGU_PERIKSA / MENUNGGU_TTD -> DITOLAK -> (revisi) DRAFT.
 * Perpindahan memakai UPDATE ... WHERE status = <asal> agar aman dari klik ganda.
 */
async function pindah(opts: {
  id: string;
  izin: Permission;
  dari: Status[];
  ke: Status;
  event: string;
  sukses: string;
  tambahan?: (lama: Record<string, unknown>) => Record<string, unknown> | undefined;
  catat?: Record<string, unknown>;
}): Promise<ActionResult> {
  try {
    const id = z.string().uuid().parse(opts.id);
    const a = await requireAuth(opts.izin);

    return await withTenant(a.tenantId, async (tx) => {
      const [row] = await tx
        .select({ status: suratKeluar.status, dataTambahan: suratKeluar.dataTambahan })
        .from(suratKeluar)
        .where(and(eq(suratKeluar.id, id), eq(suratKeluar.tenantId, a.tenantId), isNull(suratKeluar.deletedAt)))
        .limit(1);
      if (!row) return { ok: false, message: "Surat tidak ditemukan." };
      if (!opts.dari.includes(row.status as Status)) {
        return { ok: false, message: "Status surat sudah berubah. Muat ulang halaman." };
      }

      const set: Record<string, unknown> = { status: opts.ke, updatedAt: new Date() };
      const dt = opts.tambahan?.((row.dataTambahan ?? {}) as Record<string, unknown>);
      if (dt) set.dataTambahan = dt;

      const hasil = await tx
        .update(suratKeluar)
        .set(set as any)
        .where(and(eq(suratKeluar.id, id), eq(suratKeluar.status, row.status)))
        .returning({ id: suratKeluar.id });
      if (hasil.length === 0) return { ok: false, message: "Status surat sudah berubah. Muat ulang halaman." };

      await tx.insert(logAktivitas).values({
        tenantId: a.tenantId,
        userId: a.pengguna.id,
        actorRole: a.role,
        eventType: opts.event as any,
        targetTable: "surat_keluar",
        targetId: id,
        oldValues: { status: row.status },
        newValues: { status: opts.ke, ...(opts.catat ?? {}) },
      });

      revalidatePath("/surat");
      revalidatePath(`/surat/${id}`);
      return { ok: true, message: opts.sukses };
    });
  } catch (e) {
    if (e instanceof z.ZodError) return { ok: false, message: "Input tidak valid." };
    return { ok: false, message: e instanceof Error ? e.message : "Terjadi kesalahan." };
  }
}

export async function ajukanSurat(id: string) {
  return pindah({
    id,
    izin: PERMISSION.SURAT_CREATE,
    dari: ["DRAFT"],
    ke: "MENUNGGU_PERIKSA",
    event: "SUBMIT_SURAT",
    sukses: "Surat diajukan untuk diperiksa.",
  });
}

export async function periksaSurat(id: string) {
  return pindah({
    id,
    izin: PERMISSION.SURAT_PUBLISH,
    dari: ["MENUNGGU_PERIKSA"],
    ke: "MENUNGGU_TTD",
    event: "CHECK_SURAT",
    sukses: "Surat diperiksa dan siap ditandatangani.",
  });
}

export async function tolakSurat(id: string, alasan: string) {
  const a = z.string().trim().min(3, "Alasan minimal 3 karakter").max(500).safeParse(alasan);
  if (!a.success) return { ok: false, message: a.error.issues[0]?.message ?? "Alasan tidak valid." };
  return pindah({
    id,
    izin: PERMISSION.SURAT_PUBLISH,
    dari: ["MENUNGGU_PERIKSA", "MENUNGGU_TTD"],
    ke: "DITOLAK",
    event: "REJECT_SURAT",
    sukses: "Surat ditolak.",
    tambahan: (lama) => ({ ...lama, alasanPenolakan: a.data }),
    catat: { alasan: a.data },
  });
}

export async function revisiSurat(id: string) {
  return pindah({
    id,
    izin: PERMISSION.SURAT_CREATE,
    dari: ["DITOLAK"],
    ke: "DRAFT",
    event: "UPDATE_SURAT",
    sukses: "Surat dikembalikan ke draft.",
  });
}
