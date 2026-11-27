import { z } from "zod";

export const importRowSchema = z.object({
  nik: z.string().length(16, "NIK harus 16 digit").regex(/^\d{16}$/, "NIK hanya angka"),
  noKk: z.string().length(16, "No. KK harus 16 digit").regex(/^\d{16}$/, "No. KK hanya angka").optional(),
  namaLengkap: z.string().min(2, "Nama minimal 2 karakter").max(255),
  jenisKelamin: z.enum(["LAKI_LAKI", "PEREMPUAN"]),
  tempatLahir: z.string().min(1).optional(),
  tanggalLahir: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD").optional(),
  agama: z.string().optional(),
  pendidikan: z.string().optional(),
  pekerjaan: z.string().optional(),
  statusPerkawinan: z.string().optional(),
  hubunganKeluarga: z.string().optional(),
  suku: z.string().optional(),
  statusHidup: z.enum(["HIDUP", "MENINGGAL", "PINDAH"]).default("HIDUP"),
  rtId: z.string().uuid().optional(),
  rwId: z.string().uuid().optional(),
  subWilayahId: z.string().uuid().optional(),
});

export type ImportRow = z.infer<typeof importRowSchema>;

export interface ImportRowResult {
  row: number;
  data: ImportRow | null;
  error: string | null;
}

export interface ImportPreview {
  totalRows: number;
  validRows: number;
  errorRows: number;
  rows: ImportRowResult[];
  duplicates: string[]; // NIK yang duplikat dalam file atau sudah ada di DB
}