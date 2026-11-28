"use server";

import { db } from "@/db/index";
import {
  jenisSurat,
  templateSurat,
  counterSurat,
  suratKeluar,
  penduduk,
  keluarga,
  logAktivitas,
  tenantDesa,
} from "@/db/schema";
import { withTenant } from "@/db/tenant";
import { requireAuth } from "@/lib/auth-session";
import { maskNik } from "@/lib/crypto";
import {
  SuratCreateValues,
  SuratUpdateValues,
  SuratApproveValues,
  SuratSearchValues,
} from "@/lib/validations/surat";
import { generateSuratPdfWithHash } from "@/lib/surat/pdf";
import { generateQrCodeDataUrl } from "@/lib/surat/qr";
import { headers } from "next/headers";
import { eq, and, isNull, ilike, or, desc, sql } from "drizzle-orm";
import { PERMISSION } from "@/lib/rbac";
import { v4 as uuidv4 } from "uuid";

async function generateNomorSurat(
  tx: any,
  tenantId: string,
  kodeKlasifikasi: string,
  kodeTenant: string
): Promise<string> {
  const now = new Date();
  const tahun = now.getFullYear();
  const bulanRomawi = [
    "I", "II", "III", "IV", "V", "VI",
    "VII", "VIII", "IX", "X", "XI", "XII",
  ][now.getMonth()];

  const [counterRow] = await tx
    .insert(counterSurat)
    .values({
      tenantId,
      kodeKlasifikasi,
      tahun,
      counter: 1,
    })
    .onConflictDoUpdate({
      target: [counterSurat.tenantId, counterSurat.kodeKlasifikasi, counterSurat.tahun],
      set: {
        counter: sql`${counterSurat.counter} + 1`,
      },
    })
    .returning({ counter: counterSurat.counter });

  const seq = String(counterRow.counter).padStart(4, "0");
  return `${kodeKlasifikasi}/${seq}/${kodeTenant}/${bulanRomawi}/${tahun}`;
}

/**
 * Ambil daftar surat dengan pencarian, filter, dan paginasi.
 */
export async function getSuratList(
  tenantId: string,
  params: SuratSearchValues
) {
  const { q, status, jenisSuratId, page = 1, pageSize = 20 } = params;
  const offset = (page - 1) * pageSize;

  return await withTenant(tenantId, async (tx) => {
    const conditions = [
      eq(suratKeluar.tenantId, tenantId),
      isNull(suratKeluar.deletedAt),
    ];

    if (q) {
      conditions.push(
        (or(
          ilike(suratKeluar.nomorSurat, `%${q}%`),
          ilike(suratKeluar.keperluan, `%${q}%`)
        ) as any)
      );
    }

    if (status) {
      conditions.push(eq(suratKeluar.status, status as any));
    }

    if (jenisSuratId) {
      conditions.push(eq(suratKeluar.jenisSuratId, jenisSuratId));
    }

    const [data, total] = await Promise.all([
      tx
        .select({
          id: suratKeluar.id,
          nomorSurat: suratKeluar.nomorSurat,
          tanggalSurat: suratKeluar.tanggalSurat,
          keperluan: suratKeluar.keperluan,
          status: suratKeluar.status,
          metodeTtd: suratKeluar.metodeTtd,
          qrToken: suratKeluar.qrToken,
          documentHash: suratKeluar.documentHash,
          fileUrl: suratKeluar.fileUrl,
          createdAt: suratKeluar.createdAt,
          updatedAt: suratKeluar.updatedAt,
          jenisSurat: {
            id: jenisSurat.id,
            kodeKlasifikasi: jenisSurat.kodeKlasifikasi,
            nama: jenisSurat.nama,
            formatNomor: jenisSurat.formatNomor,
          },
          penduduk: {
            id: penduduk.id,
            namaLengkap: penduduk.namaLengkap,
            nikMasked: penduduk.nikMasked,
          },
        })
        .from(suratKeluar)
        .leftJoin(jenisSurat, eq(suratKeluar.jenisSuratId, jenisSurat.id))
        .leftJoin(penduduk, eq(suratKeluar.pendudukId, penduduk.id))
        .where(and(...conditions))
        .orderBy(desc(suratKeluar.createdAt))
        .limit(pageSize)
        .offset(offset),

      tx
        .select({ count: tx.$count(suratKeluar) })
        .from(suratKeluar)
        .where(and(...conditions))
        .then((r) => Number(r[0]?.count ?? 0)),
    ]);

    return { data, total, page, pageSize };
  });
}

/**
 * Ambil detail surat by ID.
 */
export async function getSuratById(tenantId: string, id: string) {
  return await withTenant(tenantId, async (tx) => {
    const [row] = await tx
      .select({
        id: suratKeluar.id,
        nomorSurat: suratKeluar.nomorSurat,
        tanggalSurat: suratKeluar.tanggalSurat,
        keperluan: suratKeluar.keperluan,
        dataTambahan: suratKeluar.dataTambahan,
        dataSnapshot: suratKeluar.dataSnapshot,
        qrToken: suratKeluar.qrToken,
        documentHash: suratKeluar.documentHash,
        metodeTtd: suratKeluar.metodeTtd,
        status: suratKeluar.status,
        fileUrl: suratKeluar.fileUrl,
        pejabatId: suratKeluar.pejabatId,
        approvedBy: suratKeluar.approvedBy,
        approvedAt: suratKeluar.approvedAt,
        createdAt: suratKeluar.createdAt,
        updatedAt: suratKeluar.updatedAt,
        jenisSurat: {
          id: jenisSurat.id,
          kodeKlasifikasi: jenisSurat.kodeKlasifikasi,
          nama: jenisSurat.nama,
          formatNomor: jenisSurat.formatNomor,
          syaratDokumen: jenisSurat.syaratDokumen,
        },
        penduduk: {
          id: penduduk.id,
          namaLengkap: penduduk.namaLengkap,
          nikMasked: penduduk.nikMasked,
          nikEncrypted: penduduk.nikEncrypted,
        },
      })
      .from(suratKeluar)
      .leftJoin(jenisSurat, eq(suratKeluar.jenisSuratId, jenisSurat.id))
      .leftJoin(penduduk, eq(suratKeluar.pendudukId, penduduk.id))
      .where(
        and(
          eq(suratKeluar.id, id),
          isNull(suratKeluar.deletedAt)
        )
      )
      .limit(1);
    return row ?? null;
  });
}

/**
 * Buat surat baru dengan penomoran otomatis atomic.
 */
export async function createSurat(values: SuratCreateValues) {
  const auth = await requireAuth(PERMISSION.SURAT_CREATE);
  const tenantId = auth.tenantId;
  const actorRole = auth.role;

  return await withTenant(tenantId, async (tx) => {
    const [pendudukData] = await tx
      .select()
      .from(penduduk)
      .where(
        and(
          eq(penduduk.id, values.pendudukId),
          isNull(penduduk.deletedAt)
        )
      )
      .limit(1);

    if (!pendudukData) {
      throw new Error("Penduduk tidak ditemukan.");
    }

    const [jenisData] = await tx
      .select()
      .from(jenisSurat)
      .where(eq(jenisSurat.id, values.jenisSuratId))
      .limit(1);

    if (!jenisData) {
      throw new Error("Jenis surat tidak ditemukan.");
    }

    const [tenantData] = await tx
      .select({ slugSubdomain: tenantDesa.slugSubdomain })
      .from(tenantDesa)
      .where(eq(tenantDesa.id, tenantId))
      .limit(1);

    const kodeTenant = tenantData?.slugSubdomain || tenantId;

    const nomorSurat = await generateNomorSurat(
      tx,
      tenantId,
      jenisData.kodeKlasifikasi,
      kodeTenant
    );

    const tanggalSurat = new Date().toISOString().slice(0, 10);

    const [newSurat] = await tx
      .insert(suratKeluar)
      .values({
        tenantId,
        jenisSuratId: values.jenisSuratId,
        pendudukId: values.pendudukId,
        nomorSurat,
        tanggalSurat,
        keperluan: values.keperluan,
        dataTambahan: values.dataTambahan ?? {},
        metodeTtd: values.metodeTtd,
        status: "DRAFT",
        qrToken: uuidv4() as any,
      })
      .returning();

    await tx.insert(logAktivitas).values({
      tenantId,
      userId: auth.pengguna.id,
      actorRole,
      eventType: "CREATE_DRAFT" as any,
      targetTable: "surat_keluar",
      targetId: newSurat.id,
      newValues: {
        nomorSurat,
        jenisSurat: jenisData.nama,
        pendudukId: values.pendudukId,
      },
    });

    return { success: true, data: newSurat };
  });
}

/**
 * Update surat (hanya DRAFT yang dapat diupdate).
 */
export async function updateSurat(id: string, values: SuratUpdateValues) {
  const auth = await requireAuth(PERMISSION.SURAT_CREATE);
  const tenantId = auth.tenantId;
  const actorRole = auth.role;

  return await withTenant(tenantId, async (tx) => {
    const existing = await tx
      .select()
      .from(suratKeluar)
      .where(
        and(
          eq(suratKeluar.id, id),
          isNull(suratKeluar.deletedAt)
        )
      )
      .limit(1);

    if (existing.length === 0) {
      throw new Error("Surat tidak ditemukan.");
    }

    if (existing[0].status !== "DRAFT") {
      throw new Error("Hanya surat dengan status DRAFT yang dapat diubah.");
    }

    const updateData: Record<string, any> = {};
    if (values.status !== undefined) updateData.status = values.status;
    if (values.catatanPetugas !== undefined) {
      updateData.dataTambahan = {
        ...(existing[0].dataTambahan as any),
        catatanPetugas: values.catatanPetugas,
      };
    }
    if (values.dataTambahan !== undefined) {
      updateData.dataTambahan = values.dataTambahan;
    }

    const [updated] = await tx
      .update(suratKeluar)
      .set(updateData)
      .where(
        and(
          eq(suratKeluar.id, id),
          isNull(suratKeluar.deletedAt)
        )
      )
      .returning();

    await tx.insert(logAktivitas).values({
      tenantId,
      userId: auth.pengguna.id,
      actorRole,
      eventType: "UPDATE_SURAT" as any,
      targetTable: "surat_keluar",
      targetId: id,
      oldValues: { status: existing[0].status },
      newValues: updateData,
    });

    return { success: true, data: updated };
  });
}

/**
 * Soft delete surat.
 */
export async function deleteSurat(id: string) {
  const auth = await requireAuth(PERMISSION.SURAT_DELETE);
  const tenantId = auth.tenantId;
  const actorRole = auth.role;

  return await withTenant(tenantId, async (tx) => {
    const [deleted] = await tx
      .update(suratKeluar)
      .set({ deletedAt: new Date() })
      .where(
        and(
          eq(suratKeluar.id, id),
          isNull(suratKeluar.deletedAt)
        )
      )
      .returning();

    if (!deleted) {
      throw new Error("Surat tidak ditemukan atau sudah dihapus.");
    }

    await tx.insert(logAktivitas).values({
      tenantId,
      userId: auth.pengguna.id,
      actorRole,
      eventType: "DELETE_SURAT" as any,
      targetTable: "surat_keluar",
      targetId: id,
      oldValues: { nomorSurat: deleted.nomorSurat, status: deleted.status },
    });

    return { success: true };
  });
}

/**
 * Setujui surat, generate PDF + QR + document_hash, simpan snapshot data.
 */
export async function approveSurat(values: SuratApproveValues) {
  const auth = await requireAuth(PERMISSION.SURAT_PUBLISH);
  const tenantId = auth.tenantId;
  const actorRole = auth.role;

  return await withTenant(tenantId, async (tx) => {
    const [suratData] = await tx
      .select({
        id: suratKeluar.id,
        nomorSurat: suratKeluar.nomorSurat,
        tanggalSurat: suratKeluar.tanggalSurat,
        keperluan: suratKeluar.keperluan,
        dataTambahan: suratKeluar.dataTambahan,
        qrToken: suratKeluar.qrToken,
        metodeTtd: suratKeluar.metodeTtd,
        status: suratKeluar.status,
        jenisSuratId: suratKeluar.jenisSuratId,
        pendudukId: suratKeluar.pendudukId,
      })
      .from(suratKeluar)
      .where(
        and(
          eq(suratKeluar.id, values.id),
          isNull(suratKeluar.deletedAt)
        )
      )
      .limit(1);

    if (!suratData) {
      throw new Error("Surat tidak ditemukan.");
    }

    if (suratData.status !== "DRAFT" && suratData.status !== "MENUNGGU_TTD") {
      throw new Error("Surat tidak dapat disetujui (status bukan DRAFT/MENUNGGU_TTD).");
    }

    const [pendudukData] = await tx
      .select({
        id: penduduk.id,
        namaLengkap: penduduk.namaLengkap,
        nikEncrypted: penduduk.nikEncrypted,
        tempatLahir: penduduk.tempatLahir,
        tanggalLahir: penduduk.tanggalLahir,
        jenisKelamin: penduduk.jenisKelamin,
        agama: penduduk.agama,
        pekerjaan: penduduk.pekerjaan,
        statusPerkawinan: penduduk.statusPerkawinan,
        suku: penduduk.suku,
        alamat: keluarga.alamat,
      })
      .from(penduduk)
      .leftJoin(keluarga, eq(penduduk.keluargaId, keluarga.id))
      .where(
        and(
          eq(penduduk.id, suratData.pendudukId!),
          isNull(penduduk.deletedAt)
        )
      )
      .limit(1);

    if (!pendudukData) {
      throw new Error("Data penduduk tidak ditemukan.");
    }

    const { decryptPII } = await import("@/lib/crypto");
    const nikUtuh = decryptPII(pendudukData.nikEncrypted);

    const [tenantData] = await tx
      .select()
      .from(tenantDesa)
      .where(eq(tenantDesa.id, tenantId))
      .limit(1);

    const customLabels = (tenantData?.customLabels as any) ?? {};
    const labelEntitas = customLabels.entitas || tenantData?.jenisEntitas || "DESA";
    const labelKepala = customLabels.kepala || "Kepala Desa";
    const labelSubWilayah = customLabels.sub_wilayah || "Dusun";

    const [jenisData] = await tx
      .select()
      .from(jenisSurat)
      .where(eq(jenisSurat.id, suratData.jenisSuratId))
      .limit(1);

    const verifyBaseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
    const qrCodeDataUrl = await generateQrCodeDataUrl(
      suratData.qrToken.toString(),
      verifyBaseUrl
    );

    const dataSnapshot = {
      nomorSurat: suratData.nomorSurat,
      tanggalTerbit: suratData.tanggalSurat,
      keperluan: suratData.keperluan,
      pemohon: {
        nama: pendudukData.namaLengkap,
        nik: nikUtuh,
        nikMasked: maskNik(nikUtuh),
        tempatLahir: pendudukData.tempatLahir,
        tanggalLahir: pendudukData.tanggalLahir,
        jenisKelamin: pendudukData.jenisKelamin,
        agama: pendudukData.agama,
        pekerjaan: pendudukData.pekerjaan,
        statusPerkawinan: pendudukData.statusPerkawinan,
        suku: pendudukData.suku,
        alamat: pendudukData.alamat,
      },
      dataTambahan: suratData.dataTambahan,
      label: {
        entitas: labelEntitas,
        kepala: labelKepala,
        subWilayah: labelSubWilayah,
      },
      qrToken: suratData.qrToken,
    };

    const { buffer, documentHash } = await generateSuratPdfWithHash({
      tenantNama: tenantData?.nama ?? "",
      tenantKabupaten: "",
      tenantKecamatan: "",
      tenantAlamat: "",
      labelEntitas,
      labelKepala,
      labelSubWilayah,
      namaSurat: jenisData?.nama ?? "Surat Keterangan",
      nomorSurat: suratData.nomorSurat,
      tanggalTerbit: suratData.tanggalSurat,
      keperluan: suratData.keperluan ?? "",
      pemohonNama: pendudukData.namaLengkap,
      pemohonNik: nikUtuh ?? "-",
      pemohonTtl: `${pendudukData.tempatLahir ?? "-"}, ${pendudukData.tanggalLahir ?? "-"}`,
      pemohonJenisKelamin: pendudukData.jenisKelamin,
      pemohonAgama: pendudukData.agama ?? "-",
      pemohonPekerjaan: pendudukData.pekerjaan ?? "-",
      pemohonStatusKawin: pendudukData.statusPerkawinan ?? "-",
      pemohonSuku: pendudukData.suku ?? null,
      pemohonAlamat: pendudukData.alamat ?? "-",
      pemohonSubWilayah: undefined,
      pejabatNama: tenantData?.nama ?? "",
      pejabatJabatan: labelKepala,
      pejabatNip: "-",
      qrCodeDataUrl,
    });

    const [updated] = await tx
      .update(suratKeluar)
      .set({
        status: "SELESAI",
        metodeTtd: values.metodeTtd,
        documentHash,
        dataSnapshot: dataSnapshot as any,
        pejabatId: values.pejabatId ?? null,
        approvedBy: auth.pengguna.id,
        approvedAt: new Date(),
        fileUrl: null,
      })
      .where(eq(suratKeluar.id, values.id))
      .returning();

    await tx.insert(logAktivitas).values({
      tenantId,
      userId: auth.pengguna.id,
      actorRole,
      eventType: "APPROVE_SURAT" as any,
      targetTable: "surat_keluar",
      targetId: values.id,
      oldValues: { status: suratData.status },
      newValues: {
        status: "SELESAI",
        documentHash,
        qrToken: suratData.qrToken,
        metodeTtd: values.metodeTtd,
      },
    });

    await tx.insert(logAktivitas).values({
      tenantId,
      userId: auth.pengguna.id,
      actorRole,
      eventType: "DECRYPT_NIK" as any,
      targetTable: "penduduk",
      targetId: pendudukData.id,
      newValues: {
        viewedField: "nik",
        namaLengkap: pendudukData.namaLengkap,
        action: "DECRYPT_NIK_FOR_SURAT_SNAPSHOT",
      },
    });

    return { success: true, data: updated, documentHash, qrToken: suratData.qrToken };
  });
}

/**
 * Cetak ulang PDF surat (regenerate dari snapshot).
 */
export async function printSurat(id: string) {
  const auth = await requireAuth(PERMISSION.SURAT_READ);
  const tenantId = auth.tenantId;
  const actorRole = auth.role;

  return await withTenant(tenantId, async (tx) => {
    const [suratData] = await tx
      .select()
      .from(suratKeluar)
      .where(
        and(
          eq(suratKeluar.id, id),
          isNull(suratKeluar.deletedAt)
        )
      )
      .limit(1);

    if (!suratData) {
      throw new Error("Surat tidak ditemukan.");
    }

    if (suratData.status !== "SELESAI") {
      throw new Error("Hanya surat SELESAI yang dapat dicetak.");
    }

    await tx.insert(logAktivitas).values({
      tenantId,
      userId: auth.pengguna.id,
      actorRole,
      eventType: "PRINT_PDF" as any,
      targetTable: "surat_keluar",
      targetId: id,
      newValues: { nomorSurat: suratData.nomorSurat },
    });

    return {
      success: true,
      fileUrl: suratData.fileUrl,
      qrToken: suratData.qrToken,
      documentHash: suratData.documentHash,
    };
  });
}

/**
 * Opsi filter untuk dropdown (jenis surat, status).
 */
export async function getSuratFilterOptions(tenantId: string) {
  return await withTenant(tenantId, async (tx) => {
    const [jenisList] = await Promise.all([
      tx
        .select({
          id: jenisSurat.id,
          kodeKlasifikasi: jenisSurat.kodeKlasifikasi,
          nama: jenisSurat.nama,
        })
        .from(jenisSurat)
        .where(eq(jenisSurat.tenantId, tenantId))
        .orderBy(jenisSurat.nama),
    ]);

    const statuses = ["DRAFT", "MENUNGGU_PERIKSA", "MENUNGGU_TTD", "SELESAI", "DITOLAK"];

    return { jenisSurat: jenisList, statuses };
  });
}