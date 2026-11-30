-- ============================================================================
-- Init SQL untuk Nagari SaaS (lokal development)
-- Membuat semua tabel, enum, index, RLS policies, dan auth tables.
-- ============================================================================

-- 1. Enum types
CREATE TYPE "public"."jenis_entitas_enum" AS ENUM ('NAGARI', 'DESA', 'KELURAHAN', 'KAMPUNG');
CREATE TYPE "public"."metode_ttd_enum" AS ENUM ('MANUAL_BASAH', 'INTERNAL_QR', 'PSRE_CERTIFIED');
CREATE TYPE "public"."jenis_sub_wilayah_enum" AS ENUM ('JORONG', 'KORONG', 'DUSUN', 'RW', 'RT');
CREATE TYPE "public"."status_hidup_enum" AS ENUM ('HIDUP', 'MENINGGAL', 'PINDAH');
CREATE TYPE "public"."jenis_kelamin_enum" AS ENUM ('LAKI_LAKI', 'PEREMPUAN');
CREATE TYPE "public"."agama_enum" AS ENUM ('ISLAM', 'KRISTEN_PROTESTAN', 'KRISTEN_KATOLIK', 'HINDU', 'BUDHA', 'KONGHUCU', 'LAINNYA');
CREATE TYPE "public"."pendidikan_enum" AS ENUM ('TIDAK_SEKOLAH', 'SD', 'SMP', 'SMA', 'SLTA', 'D1', 'D2', 'D3', 'S1', 'S2', 'S3', 'LAINNYA');
CREATE TYPE "public"."status_perkawinan_enum" AS ENUM ('BELUM_KAWIN', 'KAWIN', 'CERAI_HIDUP', 'CERAI_MATI');
CREATE TYPE "public"."hubungan_keluarga_enum" AS ENUM ('KEPALA_KELUARGA', 'ISTRI_SUAMI', 'ANAK', 'MENARA', 'LAINNYA');
CREATE TYPE "public"."jenis_peran_enum" AS ENUM ('WALI_NAGARI', 'SEKRETARIS', 'KAUR', 'KEPALA_JORONG', 'OPERATOR', 'SUPER_ADMIN_NASIONAL', 'ADMIN_PROVINSI', 'ADMIN_KABUPATEN_KOTA', 'ADMIN_KECAMATAN');
CREATE TYPE "public"."jenis_surat_klasifikasi" AS ENUM ('SK_KETERANGAN_DOMISILI', 'SK_KETERANGAN_KAWIN', 'SK_KETERANGAN_MENINGGAL', 'SK_KETERANGAN_PENDAPATAN', 'SK_KETERANGAN_TIDAK_MAMPU', 'SK_KETERANGAN_USAHA', 'LAINNYA');
CREATE TYPE "public"."status_surat_enum" AS ENUM ('DRAFT', 'MENUNGGU_PERIKSA', 'MENUNGGU_TTD', 'SELESAI', 'DITOLAK');
CREATE TYPE "public"."metode_ttd_surat_enum" AS ENUM ('MANUAL_BASAH', 'INTERNAL_QR', 'PSRE_CERTIFIED');
CREATE TYPE "public"."event_log_enum" AS ENUM ('DECRYPT_NIK', 'VIEW_NIK_FULL', 'EXPORT_EXCEL_PENDUDUK', 'IMPORT_EXCEL_PENDUDUK', 'TERBIT_SURAT', 'MUTASI_PENDUDUK', 'LOGIN', 'LOGOUT', 'UPDATE_PROFIL', 'CREATE_PENDUDUK', 'UPDATE_PENDUDUK', 'DELETE_PENDUDUK', 'SEED_MASTER', 'SEED_SUPERADMIN', 'CREATE_DRAFT', 'UPDATE_SURAT', 'DELETE_SURAT', 'APPROVE_SURAT', 'PRINT_PDF', 'SUBMIT_SURAT', 'CHECK_SURAT', 'REJECT_SURAT');

-- 2. Wilayah Nasional
CREATE TABLE IF NOT EXISTS "provinsi" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "kode_provinsi" varchar(2) NOT NULL UNIQUE,
  "nama" varchar(100) NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "provinsi_kode_idx" ON "provinsi" ("kode_provinsi");

CREATE TABLE IF NOT EXISTS "kabupaten_kota" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "provinsi_id" uuid NOT NULL REFERENCES "provinsi"("id"),
  "kode_kabupaten_kota" varchar(4) NOT NULL UNIQUE,
  "nama" varchar(100) NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "kabupaten_kota_provinsi_id_idx" ON "kabupaten_kota" ("provinsi_id");
CREATE INDEX IF NOT EXISTS "kabupaten_kota_kode_idx" ON "kabupaten_kota" ("kode_kabupaten_kota");

CREATE TABLE IF NOT EXISTS "kecamatan" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "kabupaten_kota_id" uuid NOT NULL REFERENCES "kabupaten_kota"("id"),
  "kode_kecamatan" varchar(6) NOT NULL UNIQUE,
  "nama" varchar(100) NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "kecamatan_kabupaten_id_idx" ON "kecamatan" ("kabupaten_kota_id");
CREATE INDEX IF NOT EXISTS "kecamatan_kode_idx" ON "kecamatan" ("kode_kecamatan");

-- 3. Tenant Desa
CREATE TABLE IF NOT EXISTS "tenant_desa" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "kode_kemendagri" varchar(10) NOT NULL,
  "jenis_entitas" jenis_entitas_enum NOT NULL,
  "nama" varchar(255) NOT NULL,
  "slug_subdomain" varchar(100) NOT NULL,
  "kecamatan_id" uuid REFERENCES "kecamatan"("id"),
  "custom_labels" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "metode_ttd_default" metode_ttd_enum NOT NULL DEFAULT 'MANUAL_BASAH',
  "konfigurasi_ttd" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "status_aktif" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  UNIQUE (kode_kemendagri, slug_subdomain)
);
CREATE INDEX IF NOT EXISTS "tenant_desa_slug_idx" ON "tenant_desa" ("slug_subdomain");
CREATE INDEX IF NOT EXISTS "tenant_desa_kecamatan_id_idx" ON "tenant_desa" ("kecamatan_id");
CREATE INDEX IF NOT EXISTS "tenant_desa_status_aktif_idx" ON "tenant_desa" ("status_aktif");

-- 4. Sub-wilayah, RW, RT
CREATE TABLE IF NOT EXISTS "sub_wilayah" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" uuid NOT NULL REFERENCES "tenant_desa"("id") ON DELETE CASCADE,
  "nama" varchar(100) NOT NULL,
  "kode" varchar(20),
  "jenis" jenis_sub_wilayah_enum NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "sub_wilayah_tenant_id_idx" ON "sub_wilayah" ("tenant_id");
CREATE INDEX IF NOT EXISTS "sub_wilayah_tenant_nama_idx" ON "sub_wilayah" ("tenant_id", "nama");
CREATE INDEX IF NOT EXISTS "sub_wilayah_tenant_jenis_idx" ON "sub_wilayah" ("tenant_id", "jenis");

CREATE TABLE IF NOT EXISTS "rw" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" uuid NOT NULL REFERENCES "tenant_desa"("id") ON DELETE CASCADE,
  "sub_wilayah_id" uuid REFERENCES "sub_wilayah"("id") ON DELETE SET NULL,
  "nomor_rw" varchar(10) NOT NULL,
  "nama" varchar(100),
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "rw_tenant_id_idx" ON "rw" ("tenant_id");
CREATE INDEX IF NOT EXISTS "rw_tenant_sub_wilayah_id_idx" ON "rw" ("tenant_id", "sub_wilayah_id");
CREATE INDEX IF NOT EXISTS "rw_tenant_nomor_rw_idx" ON "rw" ("tenant_id", "nomor_rw");

CREATE TABLE IF NOT EXISTS "rt" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" uuid NOT NULL REFERENCES "tenant_desa"("id") ON DELETE CASCADE,
  "rw_id" uuid NOT NULL REFERENCES "rw"("id") ON DELETE CASCADE,
  "nomor_rt" varchar(10) NOT NULL,
  "nama" varchar(100),
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "rt_tenant_id_idx" ON "rt" ("tenant_id");
CREATE INDEX IF NOT EXISTS "rt_tenant_rw_id_idx" ON "rt" ("tenant_id", "rw_id");
CREATE INDEX IF NOT EXISTS "rt_tenant_nomor_rt_idx" ON "rt" ("tenant_id", "nomor_rt");

-- 5. Keluarga & Penduduk
CREATE TABLE IF NOT EXISTS "keluarga" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" uuid NOT NULL REFERENCES "tenant_desa"("id") ON DELETE CASCADE,
  "no_kk_hash" varchar(64) NOT NULL,
  "no_kk_encrypted" text NOT NULL,
  "no_kk_masked" varchar(20),
  "alamat" text,
  "rt_id" uuid REFERENCES "rt"("id") ON DELETE SET NULL,
  "rw_id" uuid REFERENCES "rw"("id") ON DELETE SET NULL,
  "sub_wilayah_id" uuid REFERENCES "sub_wilayah"("id") ON DELETE SET NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  "deleted_at" timestamptz
);
CREATE INDEX IF NOT EXISTS "keluarga_tenant_id_idx" ON "keluarga" ("tenant_id");
CREATE INDEX IF NOT EXISTS "keluarga_tenant_no_kk_hash_idx" ON "keluarga" ("tenant_id", "no_kk_hash");
CREATE UNIQUE INDEX IF NOT EXISTS "keluarga_tenant_no_kk_hash_unique" ON "keluarga" ("tenant_id", "no_kk_hash");
CREATE INDEX IF NOT EXISTS "keluarga_tenant_rt_id_idx" ON "keluarga" ("tenant_id", "rt_id");
CREATE INDEX IF NOT EXISTS "keluarga_deleted_at_idx" ON "keluarga" ("deleted_at");

CREATE TABLE IF NOT EXISTS "penduduk" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" uuid NOT NULL REFERENCES "tenant_desa"("id") ON DELETE CASCADE,
  "keluarga_id" uuid REFERENCES "keluarga"("id") ON DELETE SET NULL,
  "nik_hash" varchar(64) NOT NULL,
  "nik_encrypted" text NOT NULL,
  "nik_masked" varchar(20) NOT NULL,
  "nama_lengkap" varchar(255) NOT NULL,
  "jenis_kelamin" jenis_kelamin_enum NOT NULL,
  "tempat_lahir" varchar(100),
  "tanggal_lahir" varchar(10),
  "agama" agama_enum,
  "pendidikan" pendidikan_enum,
  "pekerjaan" text,
  "status_perkawinan" status_perkawinan_enum,
  "hubungan_keluarga" hubungan_keluarga_enum,
  "suku" varchar(100),
  "status_hidup" status_hidup_enum NOT NULL DEFAULT 'HIDUP',
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  "deleted_at" timestamptz
);
CREATE INDEX IF NOT EXISTS "penduduk_tenant_id_idx" ON "penduduk" ("tenant_id");
CREATE INDEX IF NOT EXISTS "penduduk_tenant_nik_hash_idx" ON "penduduk" ("tenant_id", "nik_hash");
CREATE INDEX IF NOT EXISTS "penduduk_tenant_keluarga_id_idx" ON "penduduk" ("tenant_id", "keluarga_id");
CREATE INDEX IF NOT EXISTS "penduduk_tenant_status_hidup_idx" ON "penduduk" ("tenant_id", "status_hidup");
CREATE INDEX IF NOT EXISTS "penduduk_deleted_at_idx" ON "penduduk" ("deleted_at");

CREATE TABLE IF NOT EXISTS "mutasi_penduduk" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" uuid NOT NULL REFERENCES "tenant_desa"("id") ON DELETE CASCADE,
  "penduduk_id" uuid NOT NULL REFERENCES "penduduk"("id") ON DELETE CASCADE,
  "jenis_mutasi" varchar(50) NOT NULL,
  "tanggal_mutasi" varchar(10) NOT NULL,
  "alamat_asal" text,
  "alamat_tujuan" text,
  "keterangan" text,
  "bukti_file_url" varchar,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "mutasi_penduduk_tenant_id_idx" ON "mutasi_penduduk" ("tenant_id");
CREATE INDEX IF NOT EXISTS "mutasi_penduduk_tenant_penduduk_id_idx" ON "mutasi_penduduk" ("tenant_id", "penduduk_id");
CREATE INDEX IF NOT EXISTS "mutasi_penduduk_tanggal_mutasi_idx" ON "mutasi_penduduk" ("tanggal_mutasi");

-- 6. Surat
CREATE TABLE IF NOT EXISTS "jenis_surat" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" uuid NOT NULL REFERENCES "tenant_desa"("id") ON DELETE CASCADE,
  "kode_klasifikasi" varchar(10) NOT NULL,
  "nama" varchar(100) NOT NULL,
  "deskripsi" text,
  "format_nomor" varchar(100),
  "syarat_dokumen" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "jenis_surat_tenant_id_idx" ON "jenis_surat" ("tenant_id");
CREATE INDEX IF NOT EXISTS "jenis_surat_tenant_kode_idx" ON "jenis_surat" ("tenant_id", "kode_klasifikasi");

CREATE TABLE IF NOT EXISTS "template_surat" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" uuid NOT NULL REFERENCES "tenant_desa"("id") ON DELETE CASCADE,
  "jenis_surat_id" uuid NOT NULL REFERENCES "jenis_surat"("id") ON DELETE CASCADE,
  "kode_klasifikasi" varchar(10),
  "nama_template" varchar(100) NOT NULL,
  "konten_template" text,
  "file_url" text,
  "variabel_json" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "template_surat_tenant_id_idx" ON "template_surat" ("tenant_id");
CREATE INDEX IF NOT EXISTS "template_surat_tenant_jenis_surat_id_idx" ON "template_surat" ("tenant_id", "jenis_surat_id");

CREATE TABLE IF NOT EXISTS "counter_surat" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" uuid NOT NULL REFERENCES "tenant_desa"("id") ON DELETE CASCADE,
  "kode_klasifikasi" varchar(10) NOT NULL,
  "tahun" smallint NOT NULL,
  "counter" integer NOT NULL DEFAULT 0,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "counter_surat_tenant_id_idx" ON "counter_surat" ("tenant_id");
CREATE INDEX IF NOT EXISTS "counter_surat_tenant_kode_tahun_idx" ON "counter_surat" ("tenant_id", "kode_klasifikasi", "tahun");

CREATE TABLE IF NOT EXISTS "surat_keluar" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" uuid NOT NULL REFERENCES "tenant_desa"("id") ON DELETE CASCADE,
  "jenis_surat_id" uuid NOT NULL REFERENCES "jenis_surat"("id"),
  "penduduk_id" uuid REFERENCES "penduduk"("id") ON DELETE SET NULL,
  "nomor_surat" varchar(50) NOT NULL,
  "tanggal_surat" varchar(10) NOT NULL,
  "keperluan" text,
  "data_tambahan" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "data_snapshot" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "qr_token" uuid NOT NULL DEFAULT gen_random_uuid(),
  "document_hash" varchar(64),
  "metode_ttd" metode_ttd_surat_enum NOT NULL,
  "status" status_surat_enum NOT NULL DEFAULT 'DRAFT',
  "pejabat_id" uuid,
  "approved_by" uuid,
  "approved_at" timestamptz,
  "file_url" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  "deleted_at" timestamptz
);
CREATE INDEX IF NOT EXISTS "surat_keluar_tenant_id_idx" ON "surat_keluar" ("tenant_id");
CREATE INDEX IF NOT EXISTS "surat_keluar_tenant_nomor_surat_idx" ON "surat_keluar" ("tenant_id", "nomor_surat");
CREATE INDEX IF NOT EXISTS "surat_keluar_tenant_qr_token_idx" ON "surat_keluar" ("tenant_id", "qr_token");
CREATE INDEX IF NOT EXISTS "surat_keluar_tenant_status_idx" ON "surat_keluar" ("tenant_id", "status");
CREATE INDEX IF NOT EXISTS "surat_keluar_tenant_penduduk_id_idx" ON "surat_keluar" ("tenant_id", "penduduk_id");

-- 7. Akses (Peran, Izin, Pengguna)
CREATE TABLE IF NOT EXISTS "peran" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" uuid NOT NULL REFERENCES "tenant_desa"("id") ON DELETE CASCADE,
  "nama" varchar(100) NOT NULL,
  "kode" varchar(50) NOT NULL,
  "jenis" jenis_peran_enum NOT NULL,
  "deskripsi" text,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "peran_tenant_id_idx" ON "peran" ("tenant_id");
CREATE INDEX IF NOT EXISTS "peran_tenant_kode_idx" ON "peran" ("tenant_id", "kode");

CREATE TABLE IF NOT EXISTS "izin" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "peran_id" uuid NOT NULL REFERENCES "peran"("id") ON DELETE CASCADE,
  "resource" varchar(100) NOT NULL,
  "action" varchar(50) NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "izin_peran_id_idx" ON "izin" ("peran_id");
CREATE UNIQUE INDEX IF NOT EXISTS "izin_peran_resource_action_unique" ON "izin" ("peran_id", "resource", "action");

CREATE TABLE IF NOT EXISTS "pengguna" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" uuid NOT NULL REFERENCES "tenant_desa"("id") ON DELETE CASCADE,
  "auth_user_id" uuid,
  "email" varchar(255) NOT NULL UNIQUE,
  "nama_lengkap" varchar(255) NOT NULL,
  "peran_id" uuid NOT NULL REFERENCES "peran"("id"),
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  "deleted_at" timestamptz
);
CREATE INDEX IF NOT EXISTS "pengguna_tenant_id_idx" ON "pengguna" ("tenant_id");
CREATE INDEX IF NOT EXISTS "pengguna_tenant_email_idx" ON "pengguna" ("tenant_id", "email");
CREATE INDEX IF NOT EXISTS "pengguna_tenant_peran_id_idx" ON "pengguna" ("tenant_id", "peran_id");
CREATE INDEX IF NOT EXISTS "pengguna_auth_user_id_idx" ON "pengguna" ("auth_user_id");

-- 8. Log Aktivitas
CREATE TABLE IF NOT EXISTS "log_aktivitas" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" uuid NOT NULL,
  "user_id" uuid REFERENCES "pengguna"("id") ON DELETE SET NULL,
  "actor_role" varchar(100) NOT NULL,
  "event_type" event_log_enum NOT NULL,
  "target_table" varchar(100),
  "target_id" uuid,
  "old_values" jsonb,
  "new_values" jsonb,
  "ip_address" inet,
  "user_agent" text,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "log_aktivitas_tenant_created_idx" ON "log_aktivitas" ("tenant_id", "created_at");
CREATE INDEX IF NOT EXISTS "log_aktivitas_user_id_idx" ON "log_aktivitas" ("user_id");
CREATE INDEX IF NOT EXISTS "log_aktivitas_event_type_idx" ON "log_aktivitas" ("event_type");

-- 9. Better Auth Tables
CREATE TABLE IF NOT EXISTS "user" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "email" varchar(255) NOT NULL UNIQUE,
  "email_verified" boolean NOT NULL DEFAULT false,
  "name" varchar(255),
  "image" varchar(500),
  "role" varchar(50),
  "tenant_id" uuid,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "user_email_idx" ON "user" ("email");

CREATE TABLE IF NOT EXISTS "session" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "token" varchar(255) NOT NULL UNIQUE,
  "ip_address" varchar(45),
  "user_agent" text,
  "expires_at" timestamptz NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "session_user_id_idx" ON "session" ("user_id");
CREATE INDEX IF NOT EXISTS "session_token_idx" ON "session" ("token");

CREATE TABLE IF NOT EXISTS "account" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "account_id" varchar(255) NOT NULL,
  "provider_id" varchar(255) NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "access_token" text,
  "refresh_token" text,
  "id_token" text,
  "access_token_expires_at" timestamptz,
  "refresh_token_expires_at" timestamptz,
  "scope" text,
  "password" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "account_user_id_idx" ON "account" ("user_id");
CREATE INDEX IF NOT EXISTS "account_provider_idx" ON "account" ("provider_id");

CREATE TABLE IF NOT EXISTS "verification" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "identifier" varchar(255) NOT NULL,
  "value" varchar(255) NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "verification_identifier_idx" ON "verification" ("identifier");

-- 10. Row-Level Security (RLS)
ALTER TABLE "sub_wilayah" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "rw" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "rt" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "keluarga" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "penduduk" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "mutasi_penduduk" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "jenis_surat" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "template_surat" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "counter_surat" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "surat_keluar" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "peran" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "pengguna" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "log_aktivitas" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tenant_isolation_policy" ON "sub_wilayah";
DROP POLICY IF EXISTS "tenant_isolation_policy" ON "rw";
DROP POLICY IF EXISTS "tenant_isolation_policy" ON "rt";
DROP POLICY IF EXISTS "tenant_isolation_policy" ON "keluarga";
DROP POLICY IF EXISTS "tenant_isolation_policy" ON "penduduk";
DROP POLICY IF EXISTS "tenant_isolation_policy" ON "mutasi_penduduk";
DROP POLICY IF EXISTS "tenant_isolation_policy" ON "jenis_surat";
DROP POLICY IF EXISTS "tenant_isolation_policy" ON "template_surat";
DROP POLICY IF EXISTS "tenant_isolation_policy" ON "counter_surat";
DROP POLICY IF EXISTS "tenant_isolation_policy" ON "surat_keluar";
DROP POLICY IF EXISTS "tenant_isolation_policy" ON "peran";
DROP POLICY IF EXISTS "tenant_isolation_policy" ON "pengguna";
DROP POLICY IF EXISTS "tenant_isolation_policy" ON "log_aktivitas";

CREATE POLICY "tenant_isolation_policy" ON "sub_wilayah" USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY "tenant_isolation_policy" ON "rw" USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY "tenant_isolation_policy" ON "rt" USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY "tenant_isolation_policy" ON "keluarga" USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY "tenant_isolation_policy" ON "penduduk" USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY "tenant_isolation_policy" ON "mutasi_penduduk" USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY "tenant_isolation_policy" ON "jenis_surat" USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY "tenant_isolation_policy" ON "template_surat" USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY "tenant_isolation_policy" ON "counter_surat" USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY "tenant_isolation_policy" ON "surat_keluar" USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY "tenant_isolation_policy" ON "peran" USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY "tenant_isolation_policy" ON "pengguna" USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY "tenant_isolation_policy" ON "log_aktivitas" USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- 11. Fungsi SECURITY DEFINER untuk verifikasi QR token
CREATE OR REPLACE FUNCTION verify_surat_by_qr_token(p_qr_token uuid)
RETURNS TABLE (
  id uuid, nomor_surat varchar, tanggal_surat varchar, status varchar,
  document_hash varchar, data_snapshot jsonb, qr_token uuid
)
LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN QUERY SELECT id, nomor_surat, tanggal_surat, status, document_hash, data_snapshot, qr_token
  FROM surat_keluar WHERE qr_token = p_qr_token;
END;
$$;
