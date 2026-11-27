import ExcelJS from "exceljs";
import { maskNik } from "@/lib/crypto";
import type { Penduduk } from "@/db/schema/penduduk";
import { logActivity } from "@/lib/auth-session";
import { headers } from "next/headers";
import { PERMISSION } from "@/lib/rbac";
import { withTenant } from "@/db/tenant";
import { db } from "@/db/index";
import { eq } from "drizzle-orm";
import { logAktivitas } from "@/db/schema/log";
import { eventLogEnum } from "@/db/schema/log";

/**
 * Generate buffer Excel (.xlsx) dari data penduduk.
 * Data yang diekspor adalah data masking (nik_masked), bukan NIK utuh.
 * Panggil dalam konteks withTenant() dan setelah requireAuth('penduduk:export_excel').
 */
export async function generatePendudukExcelBuffer(
  penduduk: Array<
    Omit<Penduduk, "nikEncrypted"> & { nikMasked: string; namaLengkap: string }
  >
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Nagari SaaS";
  workbook.lastModifiedBy = "Sistem Digitalisasi Desa";
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet("Data Penduduk");

  sheet.columns = [
    { header: "NIK (Masked)", key: "nikMasked", width: 20 },
    { header: "Nama Lengkap", key: "namaLengkap", width: 30 },
    { header: "Jenis Kelamin", key: "jenisKelamin", width: 15 },
    { header: "Tempat Lahir", key: "tempatLahir", width: 20 },
    { header: "Tanggal Lahir", key: "tanggalLahir", width: 15 },
    { header: "Agama", key: "agama", width: 15 },
    { header: "Pendidikan", key: "pendidikan", width: 15 },
    { header: "Pekerjaan", key: "pekerjaan", width: 25 },
    { header: "Status Perkawinan", key: "statusPerkawinan", width: 20 },
    { header: "Hubungan Keluarga", key: "hubunganKeluarga", width: 20 },
    { header: "Suku", key: "suku", width: 20 },
    { header: "Status Hidup", key: "statusHidup", width: 15 },
    { header: "RT", key: "rtId", width: 10 },
    { header: "RW", key: "rwId", width: 10 },
  ];

  for (const p of penduduk) {
    sheet.addRow({
      nikMasked: p.nikMasked ?? "-",
      namaLengkap: p.namaLengkap,
      jenisKelamin: p.jenisKelamin,
      tempatLahir: p.tempatLahir ?? "-",
      tanggalLahir: p.tanggalLahir ?? "-",
      agama: p.agama ?? "-",
      pendidikan: p.pendidikan ?? "-",
      pekerjaan: p.pekerjaan ?? "-",
      statusPerkawinan: p.statusPerkawinan ?? "-",
      hubunganKeluarga: p.hubunganKeluarga ?? "-",
      suku: p.suku ?? "-",
      statusHidup: p.statusHidup,
      rtId: p.rtId ?? "-",
      rwId: p.rwId ?? "-",
    });
  }

  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1F6FB4" },
  };

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

/**
 * Wrapper aman untuk ekspor Excel dengan audit log.
 * Wajib dipanggil dari Server Action yang sudah melalui requireAuth().
 */
export async function exportPendudukExcelWithAudit(args: {
  tenantId: string;
  actorRole: string;
  userId: string | null;
  data: Array<{ nikMasked: string; namaLengkap: string; [key: string]: any }>;
  fileName?: string;
}): Promise<{ buffer: Buffer; fileName: string }> {
  const headerStore = await headers();
  const fileName =
    args.fileName ?? `penduduk_${args.tenantId}_${new Date().toISOString().slice(0, 10)}.xlsx`;

  const buffer = await generatePendudukExcelBuffer(args.data as any);

  // Tulis audit log EXPORT_EXCEL_PENDUDUK (harus dalam konteks tenant yang sudah di-set)
  await logActivity({
    tenantId: args.tenantId,
    userId: args.userId,
    actorRole: args.actorRole,
    eventType: "EXPORT_EXCEL_PENDUDUK" as any,
    targetTable: "penduduk",
    oldValues: null,
    newValues: { exportedCount: args.data.length, fileName },
    ipAddress: headerStore.get("x-forwarded-for") ?? null,
    userAgent: headerStore.get("user-agent") ?? null,
  });

  return { buffer, fileName };
}