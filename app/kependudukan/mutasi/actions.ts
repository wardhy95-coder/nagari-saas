"use server";

import { db } from "@/db/index";
import { eq, and, isNull, ilike, or, desc } from "drizzle-orm";
import { penduduk, mutasiPenduduk, logAktivitas } from "@/db/schema";
import { withTenant } from "@/db/tenant";
import { requireAuth } from "@/lib/auth-session";
import { PERMISSION } from "@/lib/rbac";
import {
  MutasiFormValues,
  MutasiSearchParams,
  mutasiSearchSchema,
} from "@/lib/validations/mutasi";
import { uploadToR2, generateR2Key } from "@/lib/storage/r2";

/**
 * Daftar mutasi penduduk dengan paginasi dan filter.
 */
export async function getMutasiList(
  tenantId: string,
  params: MutasiSearchParams
) {
  const validated = mutasiSearchSchema.parse(params);
  const { q, jenisMutasi, page = 1, pageSize = 20 } = validated;
  const offset = (page - 1) * pageSize;

  return await withTenant(tenantId, async (tx) => {
    const conditions = [
      eq(mutasiPenduduk.tenantId, tenantId),
    ];

    if (q) {
      conditions.push(
        (or(
          ilike(mutasiPenduduk.jenisMutasi, `%${q}%`),
          ilike(mutasiPenduduk.keterangan, `%${q}%`)
        ) as any)
      );
    }

    if (jenisMutasi) {
      conditions.push(eq(mutasiPenduduk.jenisMutasi, jenisMutasi));
    }

    const [data, total] = await Promise.all([
      tx
        .select({
          id: mutasiPenduduk.id,
          pendudukId: mutasiPenduduk.pendudukId,
          nikMasked: penduduk.nikMasked,
          namaLengkap: penduduk.namaLengkap,
          jenisMutasi: mutasiPenduduk.jenisMutasi,
          tanggalMutasi: mutasiPenduduk.tanggalMutasi,
          alamatAsal: mutasiPenduduk.alamatAsal,
          alamatTujuan: mutasiPenduduk.alamatTujuan,
          keterangan: mutasiPenduduk.keterangan,
          buktiFileUrl: mutasiPenduduk.buktiFileUrl,
          createdAt: mutasiPenduduk.createdAt,
        })
        .from(mutasiPenduduk)
        .leftJoin(penduduk, eq(mutasiPenduduk.pendudukId, penduduk.id))
        .where(and(...conditions))
        .orderBy(desc(mutasiPenduduk.createdAt))
        .limit(pageSize)
        .offset(offset),

      tx
        .select({ count: tx.$count(mutasiPenduduk) })
        .from(mutasiPenduduk)
        .where(and(...conditions))
        .then((r) => Number(r[0]?.count ?? 0)),
    ]);

    return { data, total, page, pageSize };
  });
}

/**
 * Catat mutasi penduduk baru.
 * Wajib: requireAuth('penduduk:update') (karena mengubah status_hidup penduduk).
 * Upload bukti ke R2, update status_hidup, insert histori mutasi, audit log MUTASI_PENDUDUK.
 */
export async function createMutasi(values: MutasiFormValues, buktiFile?: File) {
  const auth = await requireAuth(PERMISSION.PENDUDUK_UPDATE);
  const tenantId = auth.tenantId;
  const actorRole = auth.role;

  return await withTenant(tenantId, async (tx) => {
    // Verifikasi penduduk ada
    const [pendudukData] = await tx
      .select()
      .from(penduduk)
      .where(and(eq(penduduk.id, values.pendudukId), isNull(penduduk.deletedAt)))
      .limit(1);

    if (!pendudukData) {
      throw new Error("Penduduk tidak ditemukan.");
    }

    let buktiFileUrl: string | undefined;
    if (buktiFile) {
      const arrayBuffer = await buktiFile.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const key = generateR2Key("mutasi", buktiFile.name);
      buktiFileUrl = await uploadToR2({
        buffer,
        key,
        contentType: buktiFile.type,
      });
    }

    // Tentukan status_hidup baru berdasarkan jenis mutasi
    let newStatusHidup = pendudukData.statusHidup;
    if (values.jenisMutasi === "MATI") {
      newStatusHidup = "MENINGGAL";
    } else if (values.jenisMutasi === "PINDAH_KELUAR") {
      newStatusHidup = "PINDAH";
    } else if (values.jenisMutasi === "LAHIR" || values.jenisMutasi === "DATANG") {
      newStatusHidup = "HIDUP";
    }

    const [newMutasi] = await tx
      .insert(mutasiPenduduk)
      .values({
        tenantId,
        pendudukId: values.pendudukId,
        jenisMutasi: values.jenisMutasi,
        tanggalMutasi: values.tanggalMutasi ?? new Date().toISOString().slice(0, 10),
        alamatAsal: values.alamatAsal ?? null,
        alamatTujuan: values.alamatTujuan ?? null,
        keterangan: values.keterangan ?? null,
        buktiFileUrl: buktiFileUrl ?? null,
      })
      .returning();

    // Update status_hidup penduduk
    await tx
      .update(penduduk)
      .set({ statusHidup: newStatusHidup })
      .where(eq(penduduk.id, values.pendudukId));

    await tx.insert(logAktivitas).values({
      tenantId,
      userId: auth.pengguna.id,
      actorRole,
      eventType: "MUTASI_PENDUDUK" as any,
      targetTable: "mutasi_penduduk",
      targetId: newMutasi.id,
      oldValues: { statusHidup: pendudukData.statusHidup },
      newValues: {
        jenisMutasi: values.jenisMutasi,
        statusHidup: newStatusHidup,
        buktiFileUrl,
      },
    });

    return { success: true, data: newMutasi };
  });
}

/**
 * Ambil detail mutasi by ID.
 */
export async function getMutasiById(tenantId: string, id: string) {
  return await withTenant(tenantId, async (tx) => {
    const [row] = await tx
      .select()
      .from(mutasiPenduduk)
      .where(eq(mutasiPenduduk.id, id))
      .limit(1);
    return row ?? null;
  });
}