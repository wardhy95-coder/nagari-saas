import * as XLSX from "xlsx";
import { logActivity } from "@/lib/auth-session";
import { headers } from "next/headers";

/**
 * Generate buffer Excel (.xlsx) dari data penduduk.
 * Data yang diekspor adalah data masking (nik_masked), bukan NIK utuh.
 * Panggil dalam konteks withTenant() dan setelah requireAuth('penduduk:export_excel').
 */
export interface PendudukExportRow {
  nikMasked: string;
  namaLengkap: string;
  jenisKelamin?: string | null;
  tempatLahir?: string | null;
  tanggalLahir?: string | null;
  agama?: string | null;
  pendidikan?: string | null;
  pekerjaan?: string | null;
  statusPerkawinan?: string | null;
  hubunganKeluarga?: string | null;
  suku?: string | null;
  statusHidup?: string | null;
  rtId?: string | null;
  rwId?: string | null;
}

/**
 * Generate buffer Excel (.xlsx) dari data penduduk.
 * Data yang diekspor adalah data masking (nik_masked), bukan NIK utuh.
 * Buffer hasil generate dienkripsi oleh pemanggil (route ekspor) sebelum dikirim ke klien.
 */
export async function generatePendudukExcelBuffer(
  penduduk: PendudukExportRow[]
): Promise<Buffer> {
  const workbook = XLSX.utils.book_new();

  const sheetHeaders = [
    "NIK (Masked)",
    "Nama Lengkap",
    "Jenis Kelamin",
    "Tempat Lahir",
    "Tanggal Lahir",
    "Agama",
    "Pendidikan",
    "Pekerjaan",
    "Status Perkawinan",
    "Hubungan Keluarga",
    "Suku",
    "Status Hidup",
    "RT",
    "RW",
  ];

  const rows = penduduk.map((p) => [
    p.nikMasked ?? "-",
    p.namaLengkap,
    p.jenisKelamin ?? "-",
    p.tempatLahir ?? "-",
    p.tanggalLahir ?? "-",
    p.agama ?? "-",
    p.pendidikan ?? "-",
    p.pekerjaan ?? "-",
    p.statusPerkawinan ?? "-",
    p.hubunganKeluarga ?? "-",
    p.suku ?? "-",
    p.statusHidup ?? "-",
    p.rtId ?? "-",
    p.rwId ?? "-",
  ]);

  const worksheet = XLSX.utils.aoa_to_sheet([sheetHeaders, ...rows]);
  const widths = [20, 30, 15, 20, 15, 15, 15, 25, 20, 20, 20, 15, 10, 10];
  worksheet["!cols"] = widths.map((w) => ({ wch: w }));

  XLSX.utils.book_append_sheet(workbook, worksheet, "Data Penduduk");
  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
  return Buffer.from(buffer);
}

/**
 * Wrapper aman untuk ekspor Excel dengan audit log EXPORT_EXCEL_PENDUDUK.
 * Wajib dipanggil dari route / Server Action yang sudah melalui requireAuth().
 * Buffer yang dikembalikan BELUM dienkripsi; enkripsi dilakukan oleh pemanggil
 * dengan encryptFileBuffer(password, buffer).
 */
export async function exportPendudukExcelWithAudit(args: {
  tenantId: string;
  actorRole: string;
  userId: string | null;
  data: PendudukExportRow[];
  fileName?: string;
}): Promise<{ buffer: Buffer; fileName: string }> {
  const headerStore = await headers();
  const fileName =
    args.fileName ?? `penduduk_${args.tenantId}_${new Date().toISOString().slice(0, 10)}.xlsx`;

  const buffer = await generatePendudukExcelBuffer(args.data);

  await logActivity({
    tenantId: args.tenantId,
    userId: args.userId,
    actorRole: args.actorRole,
    eventType: "EXPORT_EXCEL_PENDUDUK",
    targetTable: "penduduk",
    oldValues: null,
    newValues: {
      exportedCount: args.data.length,
      fileName,
      format: "xlsx",
      encrypted: true,
    },
    ipAddress: headerStore.get("x-forwarded-for") ?? null,
    userAgent: headerStore.get("user-agent") ?? null,
  });

  return { buffer, fileName };
}