-- ============================================================================
-- Migration 003: kolom auth tambahan + nilai enum log_aktivitas
-- Aman dijalankan berulang (IF NOT EXISTS). Jalankan dengan psql, JANGAN db:push:
--   psql "$DATABASE_URL" -f db/migrations/003_auth_kolom_dan_enum_log.sql
-- (ALTER TYPE ... ADD VALUE dijalankan per pernyataan, tanpa transaksi pembungkus.)
-- ============================================================================

-- 1. Kolom tambahan Better Auth yang dipakai aplikasi
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "role" varchar(50);
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "tenant_id" uuid;
ALTER TABLE "verification" ADD COLUMN IF NOT EXISTS "updated_at" timestamptz NOT NULL DEFAULT now();

-- 2. Nilai enum event_log_enum
ALTER TYPE "public"."event_log_enum" ADD VALUE IF NOT EXISTS 'SEED_MASTER';
ALTER TYPE "public"."event_log_enum" ADD VALUE IF NOT EXISTS 'SEED_SUPERADMIN';
ALTER TYPE "public"."event_log_enum" ADD VALUE IF NOT EXISTS 'CREATE_DRAFT';
ALTER TYPE "public"."event_log_enum" ADD VALUE IF NOT EXISTS 'UPDATE_SURAT';
ALTER TYPE "public"."event_log_enum" ADD VALUE IF NOT EXISTS 'DELETE_SURAT';
ALTER TYPE "public"."event_log_enum" ADD VALUE IF NOT EXISTS 'APPROVE_SURAT';
ALTER TYPE "public"."event_log_enum" ADD VALUE IF NOT EXISTS 'PRINT_PDF';
ALTER TYPE "public"."event_log_enum" ADD VALUE IF NOT EXISTS 'SUBMIT_SURAT';
ALTER TYPE "public"."event_log_enum" ADD VALUE IF NOT EXISTS 'CHECK_SURAT';
ALTER TYPE "public"."event_log_enum" ADD VALUE IF NOT EXISTS 'REJECT_SURAT';
