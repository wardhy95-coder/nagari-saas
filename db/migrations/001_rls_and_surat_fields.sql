-- ============================================================================
# Migration 001: RLS Policies + Surat Fields (Tahap 1 MVP)
-- Aplikasi Digitalisasi Desa / Nagari Multi-Tenant
-- ============================================================================

-- 1. Tambahkan kolom yang hilang pada tabel surat
ALTER TABLE jenis_surat
  ADD COLUMN IF NOT EXISTS format_nomor VARCHAR(100),
  ADD COLUMN IF NOT EXISTS syarat_dokumen JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE template_surat
  ADD COLUMN IF NOT EXISTS konten_template TEXT,
  ADD COLUMN IF NOT EXISTS kode_klasifikasi VARCHAR(10);

ALTER TABLE surat_keluar
  ADD COLUMN IF NOT EXISTS penduduk_id UUID REFERENCES penduduk(id),
  ADD COLUMN IF NOT EXISTS keperluan TEXT,
  ADD COLUMN IF NOT EXISTS data_tambahan JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS pejabat_id UUID;

-- 2. Aktifkan Row-Level Security (RLS) pada semua tabel multi-tenant
ALTER TABLE sub_wilayah ENABLE ROW LEVEL SECURITY;
ALTER TABLE rw ENABLE ROW LEVEL SECURITY;
ALTER TABLE rt ENABLE ROW LEVEL SECURITY;
ALTER TABLE keluarga ENABLE ROW LEVEL SECURITY;
ALTER TABLE penduduk ENABLE ROW LEVEL SECURITY;
ALTER TABLE mutasi_penduduk ENABLE ROW LEVEL SECURITY;
ALTER TABLE jenis_surat ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_surat ENABLE ROW LEVEL SECURITY;
ALTER TABLE counter_surat ENABLE ROW LEVEL SECURITY;
ALTER TABLE surat_keluar ENABLE ROW LEVEL SECURITY;
ALTER TABLE peran ENABLE ROW LEVEL SECURITY;
ALTER TABLE pengguna ENABLE ROW LEVEL SECURITY;
ALTER TABLE log_aktivitas ENABLE ROW LEVEL SECURITY;

-- 3. Buat kebijakan RLS (tenant isolation)
CREATE POLICY tenant_isolation_policy ON sub_wilayah
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY tenant_isolation_policy ON rw
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY tenant_isolation_policy ON rt
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY tenant_isolation_policy ON keluarga
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY tenant_isolation_policy ON penduduk
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY tenant_isolation_policy ON mutasi_penduduk
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY tenant_isolation_policy ON jenis_surat
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY tenant_isolation_policy ON template_surat
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY tenant_isolation_policy ON counter_surat
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY tenant_isolation_policy ON surat_keluar
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY tenant_isolation_policy ON peran
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY tenant_isolation_policy ON pengguna
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
CREATE POLICY tenant_isolation_policy ON log_aktivitas
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- 4. Indeks komposit wajib
CREATE INDEX IF NOT EXISTS idx_sub_wilayah_tenant_nama ON sub_wilayah (tenant_id, nama);
CREATE INDEX IF NOT EXISTS idx_rw_tenant_nomor ON rw (tenant_id, nomor_rw);
CREATE INDEX IF NOT EXISTS idx_rt_tenant_nomor ON rt (tenant_id, nomor_rt);
CREATE INDEX IF NOT EXISTS idx_keluarga_tenant_no_kk_hash ON keluarga (tenant_id, no_kk_hash);
CREATE INDEX IF NOT EXISTS idx_penduduk_tenant_nik_hash ON penduduk (tenant_id, nik_hash);
CREATE INDEX IF NOT EXISTS idx_penduduk_tenant_nama ON penduduk (tenant_id, nama_lengkap);
CREATE INDEX IF NOT EXISTS idx_penduduk_tenant_status ON penduduk (tenant_id, status_hidup);
CREATE INDEX IF NOT EXISTS idx_mutasi_tenant_penduduk ON mutasi_penduduk (tenant_id, penduduk_id);
CREATE INDEX IF NOT EXISTS idx_jenis_surat_tenant_kode ON jenis_surat (tenant_id, kode_klasifikasi);
CREATE INDEX IF NOT EXISTS idx_template_surat_tenant_jenis ON template_surat (tenant_id, jenis_surat_id);
CREATE INDEX IF NOT EXISTS idx_counter_surat_tenant_kode_tahun ON counter_surat (tenant_id, kode_klasifikasi, tahun);
CREATE INDEX IF NOT EXISTS idx_surat_keluar_tenant_nomor ON surat_keluar (tenant_id, nomor_surat);
CREATE INDEX IF NOT EXISTS idx_surat_keluar_tenant_qr ON surat_keluar (tenant_id, qr_token);
CREATE INDEX IF NOT EXISTS idx_surat_keluar_tenant_status ON surat_keluar (tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_surat_keluar_tenant_penduduk ON surat_keluar (tenant_id, penduduk_id);
CREATE INDEX IF NOT EXISTS idx_peran_tenant_kode ON peran (tenant_id, kode);
CREATE INDEX IF NOT EXISTS idx_pengguna_tenant_email ON pengguna (tenant_id, email);
CREATE INDEX IF NOT EXISTS idx_log_aktivitas_tenant_created ON log_aktivitas (tenant_id, created_at);
CREATE INDEX IF NOT EXISTS idx_log_aktivitas_tenant_event ON log_aktivitas (tenant_id, event_type);

-- 6. Fungsi SECURITY DEFINER untuk verifikasi publik (bypass RLS)
--    Karena halaman /verify/[qrToken] tidak memiliki konteks tenant,
--    fungsi ini berjalan dengan hak pemilik tabel untuk melewati RLS.
CREATE OR REPLACE FUNCTION verify_surat_by_qr_token(p_qr_token uuid)
RETURNS TABLE (
  id uuid,
  nomor_surat varchar,
  tanggal_surat varchar,
  status varchar,
  document_hash varchar,
  data_snapshot jsonb,
  qr_token uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT id, nomor_surat, tanggal_surat, status, document_hash, data_snapshot, qr_token
  FROM surat_keluar
  WHERE qr_token = p_qr_token;
END;
$$;

-- 5. Seed 8 jenis surat prioritas MVP (contoh untuk satu tenant)
-- Jalankan per tenant setelah tenant_desa dibuat. Ganti <tenant_uuid> dengan id tenant aktual.
INSERT INTO jenis_surat (tenant_id, kode_klasifikasi, nama, format_nomor, syarat_dokumen, created_at, updated_at)
VALUES
  ('<tenant_uuid>', '470', 'Surat Keterangan Domisili', '470/{{seq}}/{{kode_tenant}}/{{bulan_romawi}}/{{tahun}}', '["lama_tinggal", "alamat_domisili_sekarang"]', now(), now()),
  ('<tenant_uuid>', '401', 'Surat Keterangan Tidak Mampu (SKTM)', '401/{{seq}}/{{kode_tenant}}/{{bulan_romawi}}/{{tahun}}', '["penghasilan_per_bulan", "jumlah_tanggungan", "tujuan_bantuan"]', now(), now()),
  ('<tenant_uuid>', '503', 'Surat Keterangan Usaha (SKU)', '503/{{seq}}/{{kode_tenant}}/{{bulan_romawi}}/{{tahun}}', '["nama_usaha", "jenis_usaha", "alamat_usaha", "tahun_mulai"]', now(), now()),
  ('<tenant_uuid>', '331', 'Surat Pengantar SKCK', '331/{{seq}}/{{kode_tenant}}/{{bulan_romawi}}/{{tahun}}', '["tujuan_skck"]', now(), now()),
  ('<tenant_uuid>', '474.1', 'Surat Keterangan Kelahiran', '474.1/{{seq}}/{{kode_tenant}}/{{bulan_romawi}}/{{tahun}}', '["nama_bayi", "jam_lahir", "tempat_persalinan", "anak_ke", "nik_ibu", "nik_ayah"]', now(), now()),
  ('<tenant_uuid>', '474.3', 'Surat Keterangan Kematian', '474.3/{{seq}}/{{kode_tenant}}/{{bulan_romawi}}/{{tahun}}', '["tanggal_meninggal", "jam_meninggal", "tempat_meninggal", "penyebab"]', now(), now()),
  ('<tenant_uuid>', '475', 'Surat Keterangan Pindah Datang / Keluar', '475/{{seq}}/{{kode_tenant}}/{{bulan_romawi}}/{{tahun}}', '["alamat_tujuan", "alasan_pindah", "daftar_pengikut"]', now(), now()),
  ('<tenant_uuid>', '474.2', 'Surat Pengantar Nikah (Model N1-N4)', '474.2/{{seq}}/{{kode_tenant}}/{{bulan_romawi}}/{{tahun}}', '["status_perkawinan_detail", "data_orang_tua", "suku_calon"]', now(), now())
ON CONFLICT (tenant_id, kode_klasifikasi) DO NOTHING;