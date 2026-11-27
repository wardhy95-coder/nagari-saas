import { z } from "zod";

export const suratCreateSchema = z.object({
  jenisSuratId: z.string().uuid("Jenis surat harus dipilih"),
  pendudukId: z.string().uuid("Penduduk harus dipilih"),
  keperluan: z.string().min(1, "Keperluan wajib diisi"),
  dataTambahan: z.record(z.string(), z.any()).optional().default({}),
  metodeTtd: z.enum(["MANUAL_BASAH", "INTERNAL_QR", "PSRE_CERTIFIED"]),
});

export const suratUpdateSchema = z.object({
  id: z.string().uuid(),
  status: z
    .enum(["DRAFT", "MENUNGGU_PERIKSA", "MENUNGGU_TTD", "SELESAI", "DITOLAK"])
    .optional(),
  catatanPetugas: z.string().optional(),
  dataTambahan: z.record(z.string(), z.any()).optional(),
});

export const suratApproveSchema = z.object({
  id: z.string().uuid(),
  pejabatId: z.string().uuid().optional(),
  metodeTtd: z.enum(["MANUAL_BASAH", "INTERNAL_QR", "PSRE_CERTIFIED"]),
});

export const suratSearchSchema = z.object({
  q: z.string().optional(),
  status: z.string().optional(),
  jenisSuratId: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(20),
});

// Alias dengan huruf awal besar untuk kompatibilitas
export const SuratCreateSchema = suratCreateSchema;
export const SuratUpdateSchema = suratUpdateSchema;
export const SuratApproveSchema = suratApproveSchema;
export const SuratSearchParams = suratSearchSchema;

export type SuratCreateValues = z.infer<typeof suratCreateSchema>;
export type SuratUpdateValues = z.infer<typeof suratUpdateSchema>;
export type SuratApproveValues = z.infer<typeof suratApproveSchema>;
export type SuratSearchValues = z.infer<typeof suratSearchSchema>;