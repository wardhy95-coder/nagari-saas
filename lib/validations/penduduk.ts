import { z } from "zod";

export const nikSchema = z
  .string()
  .length(16, "NIK harus 16 digit")
  .regex(/^\d{16}$/, "NIK hanya boleh berisi angka");

export const noKkSchema = z
  .string()
  .length(16, "No. KK harus 16 digit")
  .regex(/^\d{16}$/, "No. KK hanya boleh berisi angka")
  .optional();

export const tanggalLahirSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD")
  .optional();

export const pendudukFormSchema = z.object({
  nik: nikSchema,
  noKk: noKkSchema,
  namaLengkap: z.string().min(2, "Nama lengkap minimal 2 karakter").max(255),
  jenisKelamin: z.enum(["LAKI_LAKI", "PEREMPUAN"], {
    required_error: "Jenis kelamin wajib dipilih",
  }),
  tempatLahir: z.string().min(1, "Tempat lahir wajib diisi").optional(),
  tanggalLahir: tanggalLahirSchema,
  agama: z
    .enum([
      "ISLAM",
      "KRISTEN_PROTESTAN",
      "KRISTEN_KATOLIK",
      "HINDU",
      "BUDHA",
      "KONGHUCU",
      "LAINNYA",
    ])
    .optional(),
  pendidikan: z
    .enum([
      "TIDAK_SEKOLAH",
      "SD",
      "SMP",
      "SMA",
      "D1",
      "D2",
      "D3",
      "S1",
      "S2",
      "S3",
      "LAINNYA",
    ])
    .optional(),
  pekerjaan: z.string().optional(),
  statusPerkawinan: z
    .enum(["BELUM_KAWIN", "KAWIN", "CERAI_HIDUP", "CERAI_MATI"])
    .optional(),
  hubunganKeluarga: z
    .enum(["KEPALA_KELUARGA", "ISTRI_SUAMI", "ANAK", "MENARA", "LAINNYA"])
    .optional(),
  suku: z.string().optional(),
  statusHidup: z.enum(["HIDUP", "MENINGGAL", "PINDAH"]).default("HIDUP"),
  keluargaId: z.string().uuid().optional(),
  rtId: z.string().uuid().optional(),
  rwId: z.string().uuid().optional(),
  subWilayahId: z.string().uuid().optional(),
});

export const pendudukCreateSchema = pendudukFormSchema;

export type PendudukFormValues = z.infer<typeof pendudukFormSchema>;

/**
 * Skema untuk edit: NIK tidak boleh diubah melalui formulir edit
 * (NIK terenkripsi diubah hanya melalui alur terpisah / hapus & daftar ulang).
 */
export const pendudukUpdateSchema = pendudukFormSchema.partial().omit({ nik: true });

export const pendudukSearchSchema = z.object({
  q: z.string().optional(), // pencarian NIK atau Nama
  subWilayahId: z.string().uuid().optional(),
  suku: z.string().optional(),
  statusHidup: z.enum(["HIDUP", "MENINGGAL", "PINDAH"]).optional(),
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(20),
});

export type PendudukSearchParams = z.infer<typeof pendudukSearchSchema>;