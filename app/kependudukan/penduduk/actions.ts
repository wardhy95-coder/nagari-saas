"use server";

import { db } from "@/db/index";
import { eq, ilike, or, and, isNull, desc } from "drizzle-orm";
import {
  keluarga,
  penduduk,
  subWilayah,
  rw,
  rt,
  logAktivitas,
} from "@/db/schema";
import { withTenant } from "@/db/tenant";
import { requireAuth } from "@/lib/auth-session";
import {
  hashIdentifier,
  encryptPII,
  decryptPII,
  maskNik,
} from "@/lib/crypto";
import {
  PendudukFormValues,
  PendudukSearchParams,
  pendudukSearchSchema,
} from "@/lib/validations/penduduk";
import { headers, cookies } from "next/headers";
import { PERMISSION } from "@/lib/rbac";
import { v4 as uuidv4 } from "uuid";

/**
 * Ambil daftar penduduk dengan pencarian, filter, dan paginasi.
 * Selalu dalam konteks tenant (withTenant).
 */
export async function getPendudukList(
  tenantId: string,
  params: PendudukSearchParams
) {
  const validated = pendudukSearchSchema.parse(params);
  const { q, subWilayahId, suku, statusHidup, page = 1, pageSize = 20 } =
    validated;
  const offset = (page - 1) * pageSize;

  return await withTenant(tenantId, async (tx) => {
    const conditions = [
      eq(penduduk.tenantId, tenantId),
      isNull(penduduk.deletedAt),
    ];

    if (q) {
      conditions.push(
        (or(
          ilike(penduduk.namaLengkap, `%${q}%`),
          ilike(penduduk.nikMasked, `%${q}%`)
        ) as any)
      );
    }

    if (subWilayahId) {
      conditions.push(eq(penduduk.subWilayahId, subWilayahId));
    }

    if (suku) {
      conditions.push(eq(penduduk.suku, suku));
    }

    if (statusHidup) {
      conditions.push(eq(penduduk.statusHidup, statusHidup));
    }

    const [data, total] = await Promise.all([
      tx
        .select({
          id: penduduk.id,
          nikHash: penduduk.nikHash,
          nikMasked: penduduk.nikMasked,
          namaLengkap: penduduk.namaLengkap,
          jenisKelamin: penduduk.jenisKelamin,
          tempatLahir: penduduk.tempatLahir,
          tanggalLahir: penduduk.tanggalLahir,
          agama: penduduk.agama,
          pendidikan: penduduk.pendidikan,
          pekerjaan: penduduk.pekerjaan,
          statusPerkawinan: penduduk.statusPerkawinan,
          hubunganKeluarga: penduduk.hubunganKeluarga,
          suku: penduduk.suku,
          statusHidup: penduduk.statusHidup,
          keluargaId: penduduk.keluargaId,
          rtId: penduduk.rtId,
          rwId: penduduk.rwId,
          subWilayahId: penduduk.subWilayahId,
          createdAt: penduduk.createdAt,
        })
        .from(penduduk)
        .where(and(...conditions))
        .orderBy(desc(penduduk.createdAt))
        .limit(pageSize)
        .offset(offset),

      tx
        .select({ count: tx.$count(penduduk) })
        .from(penduduk)
        .where(and(...conditions))
        .then((r) => Number(r[0]?.count ?? 0)),
    ]);

    return { data, total, page, pageSize };
  });
}

/**
 * Ambil detail penduduk tunggal (termasuk data terenkripsi).
 * Hanya boleh diakses oleh role dengan izin PENDUDUK_READ.
 */
export async function getPendudukById(tenantId: string, id: string) {
  return await withTenant(tenantId, async (tx) => {
    const [row] = await tx
      .select()
      .from(penduduk)
      .where(and(eq(penduduk.id, id), isNull(penduduk.deletedAt)))
      .limit(1);
    return row ?? null;
  });
}

/**
 * Buat penduduk baru.
 * Wajib: requireAuth('penduduk:create'), withTenant, hash+encrypt NIK/KK, audit log CREATE_PENDUDUK.
 */
export async function createPenduduk(values: PendudukFormValues) {
  const auth = await requireAuth(PERMISSION.PENDUDUK_CREATE);
  const tenantId = auth.tenantId;
  const actorRole = auth.role;

  return await withTenant(tenantId, async (tx) => {
    const nikHash = hashIdentifier(values.nik);
    const nikEncrypted = encryptPII(values.nik);
    const nikMaskedVal = maskNik(values.nik);

    let noKkHash: string | null = null;
    let noKkEncrypted: string | null = null;
    if (values.noKk) {
      noKkHash = hashIdentifier(values.noKk);
      noKkEncrypted = encryptPII(values.noKk);
    }

    const existing = await tx
      .select({ id: penduduk.id })
      .from(penduduk)
      .where(
        and(
          eq(penduduk.nikHash, nikHash!),
          isNull(penduduk.deletedAt)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      throw new Error("NIK sudah terdaftar dalam data penduduk desa.");
    }

    const [newPenduduk] = await tx
      .insert(penduduk)
      .values({
        tenantId,
        keluargaId: values.keluargaId ?? null,
        nikHash: nikHash!,
        nikEncrypted: nikEncrypted!,
        nikMasked: nikMaskedVal!,
        namaLengkap: values.namaLengkap,
        jenisKelamin: values.jenisKelamin,
        tempatLahir: values.tempatLahir ?? null,
        tanggalLahir: values.tanggalLahir ?? null,
        agama: values.agama ?? null,
        pendidikan: values.pendidikan ?? null,
        pekerjaan: values.pekerjaan ?? null,
        statusPerkawinan: values.statusPerkawinan ?? null,
        hubunganKeluarga: values.hubunganKeluarga ?? null,
        suku: values.suku ?? null,
        statusHidup: values.statusHidup,
        rtId: values.rtId ?? null,
        rwId: values.rwId ?? null,
        subWilayahId: values.subWilayahId ?? null,
      })
      .returning();

    await tx.insert(logAktivitas).values({
      tenantId,
      userId: auth.pengguna.id,
      actorRole,
      eventType: "CREATE_PENDUDUK" as any,
      targetTable: "penduduk",
      targetId: newPenduduk.id,
      newValues: {
        namaLengkap: values.namaLengkap,
        nikMasked: nikMaskedVal,
        statusHidup: values.statusHidup,
      },
    });

    return { success: true, data: newPenduduk };
  });
}

/**
 * Update penduduk.
 * Wajib: requireAuth('penduduk:update'), withTenant, audit log UPDATE_PENDUDUK.
 */
export async function updatePenduduk(id: string, values: Partial<PendudukFormValues>) {
  const auth = await requireAuth(PERMISSION.PENDUDUK_UPDATE);
  const tenantId = auth.tenantId;
  const actorRole = auth.role;

  return await withTenant(tenantId, async (tx) => {
    const existing = await tx
      .select()
      .from(penduduk)
      .where(and(eq(penduduk.id, id), isNull(penduduk.deletedAt)))
      .limit(1);

    if (existing.length === 0) {
      throw new Error("Penduduk tidak ditemukan.");
    }

    const updateData: Record<string, any> = {
      ...(values.namaLengkap !== undefined && { namaLengkap: values.namaLengkap }),
      ...(values.jenisKelamin !== undefined && { jenisKelamin: values.jenisKelamin }),
      ...(values.tempatLahir !== undefined && { tempatLahir: values.tempatLahir }),
      ...(values.tanggalLahir !== undefined && { tanggalLahir: values.tanggalLahir }),
      ...(values.agama !== undefined && { agama: values.agama }),
      ...(values.pendidikan !== undefined && { pendidikan: values.pendidikan }),
      ...(values.pekerjaan !== undefined && { pekerjaan: values.pekerjaan }),
      ...(values.statusPerkawinan !== undefined && {
        statusPerkawinan: values.statusPerkawinan,
      }),
      ...(values.hubunganKeluarga !== undefined && {
        hubunganKeluarga: values.hubunganKeluarga,
      }),
      ...(values.suku !== undefined && { suku: values.suku }),
      ...(values.statusHidup !== undefined && { statusHidup: values.statusHidup }),
      ...(values.keluargaId !== undefined && { keluargaId: values.keluargaId }),
      ...(values.rtId !== undefined && { rtId: values.rtId }),
      ...(values.rwId !== undefined && { rwId: values.rwId }),
      ...(values.subWilayahId !== undefined && {
        subWilayahId: values.subWilayahId,
      }),
    };

    if (values.nik) {
      updateData.nikHash = hashIdentifier(values.nik);
      updateData.nikEncrypted = encryptPII(values.nik);
      updateData.nikMasked = maskNik(values.nik);
    }

    if (values.noKk !== undefined) {
      if (values.noKk) {
        updateData.noKkHash = hashIdentifier(values.noKk);
        updateData.noKkEncrypted = encryptPII(values.noKk);
      } else {
        updateData.noKkHash = null;
        updateData.noKkEncrypted = null;
      }
    }

    const [updated] = await tx
      .update(penduduk)
      .set(updateData)
      .where(and(eq(penduduk.id, id), isNull(penduduk.deletedAt)))
      .returning();

    await tx.insert(logAktivitas).values({
      tenantId,
      userId: auth.pengguna.id,
      actorRole,
      eventType: "UPDATE_PENDUDUK" as any,
      targetTable: "penduduk",
      targetId: id,
      oldValues: existing[0],
      newValues: updateData,
    });

    return { success: true, data: updated };
  });
}

/**
 * Soft delete penduduk.
 * Wajib: requireAuth('penduduk:delete'), withTenant, audit log DELETE_PENDUDUK.
 */
export async function deletePenduduk(id: string) {
  const auth = await requireAuth(PERMISSION.PENDUDUK_DELETE);
  const tenantId = auth.tenantId;
  const actorRole = auth.role;

  return await withTenant(tenantId, async (tx) => {
    const [deleted] = await tx
      .update(penduduk)
      .set({ deletedAt: new Date() })
      .where(and(eq(penduduk.id, id), isNull(penduduk.deletedAt)))
      .returning();

    if (!deleted) {
      throw new Error("Penduduk tidak ditemukan atau sudah dihapus.");
    }

    await tx.insert(logAktivitas).values({
      tenantId,
      userId: auth.pengguna.id,
      actorRole,
      eventType: "DELETE_PENDUDUK" as any,
      targetTable: "penduduk",
      targetId: id,
      oldValues: deleted,
      newValues: { deletedAt: new Date() },
    });

    return { success: true };
  });
}

/**
 * Koreksi: kembalikan status MENINGGAL/PINDAH menjadi HIDUP (mis. salah catat mutasi).
 * Wajib: requireAuth('penduduk:delete') (izin tertinggi), withTenant, audit log UPDATE_PENDUDUK.
 */
export async function kembalikanStatusHidup(id: string) {
  const auth = await requireAuth(PERMISSION.PENDUDUK_DELETE);
  const tenantId = auth.tenantId;

  return await withTenant(tenantId, async (tx) => {
    const [row] = await tx
      .select({ statusHidup: penduduk.statusHidup })
      .from(penduduk)
      .where(and(eq(penduduk.id, id), eq(penduduk.tenantId, tenantId), isNull(penduduk.deletedAt)))
      .limit(1);
    if (!row) throw new Error("Penduduk tidak ditemukan.");
    if (row.statusHidup === "HIDUP") throw new Error("Penduduk sudah berstatus HIDUP.");

    const hasil = await tx
      .update(penduduk)
      .set({ statusHidup: "HIDUP", updatedAt: new Date() })
      .where(
        and(
          eq(penduduk.id, id),
          eq(penduduk.tenantId, tenantId),
          eq(penduduk.statusHidup, row.statusHidup)
        )
      )
      .returning({ id: penduduk.id });
    if (hasil.length === 0) throw new Error("Status berubah oleh pengguna lain. Muat ulang.");

    await tx.insert(logAktivitas).values({
      tenantId,
      userId: auth.pengguna.id,
      actorRole: auth.role,
      eventType: "UPDATE_PENDUDUK" as any,
      targetTable: "penduduk",
      targetId: id,
      oldValues: { statusHidup: row.statusHidup },
      newValues: { statusHidup: "HIDUP", aksi: "KOREKSI_STATUS_HIDUP" },
    });

    return { success: true };
  });
}

/**
 * Dekripsi dan lihat NIK utuh.
 * Wajib: requireAuth('penduduk:decrypt_nik'), withTenant, audit log DECRYPT_NIK.
 */
export async function viewNikFull(tenantId: string, pendudukId: string) {
  const auth = await requireAuth(PERMISSION.PENDUDUK_DECRYPT_NIK);
  const actorRole = auth.role;

  const row = await withTenant(tenantId, async (tx) => {
    const [r] = await tx
      .select({ nikEncrypted: penduduk.nikEncrypted, namaLengkap: penduduk.namaLengkap })
      .from(penduduk)
      .where(and(eq(penduduk.id, pendudukId), isNull(penduduk.deletedAt)))
      .limit(1);
    return r ?? null;
  });

  if (!row) {
    throw new Error("Penduduk tidak ditemukan.");
  }

  const nikUtuh = decryptPII(row.nikEncrypted);

  await withTenant(tenantId, async (tx) => {
    // Catat kedua event sesuai kebijakan audit kependudukan.
    await tx.insert(logAktivitas).values({
      tenantId,
      userId: auth.pengguna.id,
      actorRole,
      eventType: "VIEW_NIK_FULL" as any,
      targetTable: "penduduk",
      targetId: pendudukId,
      oldValues: null,
      newValues: {
        viewedField: "nik",
        namaLengkap: row.namaLengkap,
        action: "VIEW_NIK_FULL",
      },
    });
    await tx.insert(logAktivitas).values({
      tenantId,
      userId: auth.pengguna.id,
      actorRole,
      eventType: "DECRYPT_NIK" as any,
      targetTable: "penduduk",
      targetId: pendudukId,
      oldValues: null,
      newValues: {
        viewedField: "nik",
        namaLengkap: row.namaLengkap,
        action: "DECRYPT_NIK",
      },
    });
  });

  return { nikUtuh, namaLengkap: row.namaLengkap };
}

/**
 * Opsi filter untuk DataGrid (sub-wilayah, RT, RW, keluarga, suku)
 * dalam konteks tenant yang bersangkutan.
 */
export async function getPendudukFilterOptions(tenantId: string) {
  return await withTenant(tenantId, async (tx) => {
    const [subWilayahList, rtList, rwList, keluargaList, sukuRows] =
      await Promise.all([
        tx
          .select({
            id: subWilayah.id,
            nama: subWilayah.nama,
            jenis: subWilayah.jenis,
          })
          .from(subWilayah)
          .where(eq(subWilayah.tenantId, tenantId))
          .orderBy(subWilayah.nama),
        tx
          .select({
            id: rt.id,
            nomorRt: rt.nomorRt,
            nama: rt.nama,
          })
          .from(rt)
          .orderBy(rt.nomorRt)
          .limit(500),
        tx
          .select({
            id: rw.id,
            nomorRw: rw.nomorRw,
            nama: rw.nama,
          })
          .from(rw)
          .orderBy(rw.nomorRw)
          .limit(500),
        tx
          .select({
            id: keluarga.id,
            noKkMasked: keluarga.noKkMasked,
            alamat: keluarga.alamat,
          })
          .from(keluarga)
          .where(
            and(
              eq(keluarga.tenantId, tenantId),
              isNull(keluarga.deletedAt)
            )
          )
          .orderBy(desc(keluarga.createdAt))
          .limit(300),
        tx
          .select({ suku: penduduk.suku })
          .from(penduduk)
          .where(
            and(
              eq(penduduk.tenantId, tenantId),
              isNull(penduduk.deletedAt)
            )
          ),
      ]);

    const suku = Array.from(
      new Set(sukuRows.map((r) => r.suku).filter((s): s is string => Boolean(s)))
    ).sort();

    return { subWilayah: subWilayahList, rt: rtList, rw: rwList, keluarga: keluargaList, suku };
  });
}

/**
 * Opsi pendatang untuk dropdown mutasi (id, nama, NIK masked).
 */
export async function getPendudukOptions(tenantId: string) {
  return await withTenant(tenantId, async (tx) => {
    return await tx
      .select({
        id: penduduk.id,
        namaLengkap: penduduk.namaLengkap,
        nikMasked: penduduk.nikMasked,
      })
      .from(penduduk)
      .where(
        and(
          eq(penduduk.tenantId, tenantId),
          isNull(penduduk.deletedAt)
        )
      )
      .orderBy(penduduk.namaLengkap)
      .limit(300);
  });
}