import { z } from "zod";

export const mutasiFormSchema = z.object({
  pendudukId: z.string().uuid("Penduduk wajib dipilih"),
  jenisMutasi: z.enum(["LAHIR", "MATI", "PINDAH_KELUAR", "DATANG"], {
    required_error: "Jenis mutasi wajib dipilih",
  }),
  tanggalMutasi: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD").optional(),
  alamatAsal: z.string().optional(),
  alamatTujuan: z.string().optional(),
  keterangan: z.string().optional(),
  buktiFileUrl: z.string().optional(), // diisi setelah upload ke R2
});

export type MutasiFormValues = z.infer<typeof mutasiFormSchema>;

export const mutasiSearchSchema = z.object({
  q: z.string().optional(),
  jenisMutasi: z.enum(["LAHIR", "MATI", "PINDAH_KELUAR", "DATANG"]).optional(),
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(20),
});

export type MutasiSearchParams = z.infer<typeof mutasiSearchSchema>;