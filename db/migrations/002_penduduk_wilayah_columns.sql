-- ============================================================================
# Migration 002: Penduduk Wilayah Columns (rt_id, rw_id, sub_wilayah_id)
-- Aplikasi Digitalisasi Desa / Nagari Multi-Tenant
-- ============================================================================

-- 1. Tambahkan kolom wilayah pada tabel penduduk (Opsi A: duplikasi wilayah di tingkat penduduk)
ALTER TABLE penduduk
  ADD COLUMN IF NOT EXISTS rt_id UUID REFERENCES rt(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS rw_id UUID REFERENCES rw(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS sub_wilayah_id UUID REFERENCES sub_wilayah(id) ON DELETE SET NULL;

-- 2. Indeks untuk filter dan pencarian wilayah pada penduduk
CREATE INDEX IF NOT EXISTS idx_penduduk_tenant_rt_id ON penduduk (tenant_id, rt_id);
CREATE INDEX IF NOT EXISTS idx_penduduk_tenant_rw_id ON penduduk (tenant_id, rw_id);
CREATE INDEX IF NOT EXISTS idx_penduduk_tenant_sub_wilayah_id ON penduduk (tenant_id, sub_wilayah_id);