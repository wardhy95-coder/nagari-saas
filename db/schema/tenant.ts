import {
  pgTable,
  uuid,
  varchar,
  jsonb,
  boolean,
  timestamp,
  pgEnum,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { kecamatan } from "./wilayah";

export const jenisEntitasEnum = pgEnum("jenis_entitas_enum", [
  "NAGARI",
  "DESA",
  "KELURAHAN",
  "KAMPUNG",
]);

export const metodeTtdEnum = pgEnum("metode_ttd_enum", [
  "MANUAL_BASAH",
  "INTERNAL_QR",
  "PSRE_CERTIFIED",
]);

/**
 * TENANT DESA
 * Root entitas multi-tenant. Setiap transaksi backend wajib
 * SET LOCAL app.current_tenant_id = tenant_desa.id
 */
export const tenantDesa = pgTable(
  "tenant_desa",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    kodeKemendagri: varchar("kode_kemendagri", { length: 10 }).notNull().unique(),
    jenisEntitas: jenisEntitasEnum("jenis_entitas").notNull(),
    nama: varchar("nama", { length: 255 }).notNull(),
    slugSubdomain: varchar("slug_subdomain", { length: 100 }).notNull().unique(),
    kecamatanId: uuid("kecamatan_id").references(() => kecamatan.id),
    customLabels: jsonb("custom_labels").notNull().default(sql`'{}'::jsonb`),
    metodeTtdDefault: metodeTtdEnum("metode_ttd_default").notNull().default("MANUAL_BASAH"),
    konfigurasiTtd: jsonb("konfigurasi_ttd").notNull().default(sql`'{}'::jsonb`),
    statusAktif: boolean("status_aktif").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    slugIdx: index("tenant_desa_slug_idx").on(table.slugSubdomain),
    kecamatanIdx: index("tenant_desa_kecamatan_id_idx").on(table.kecamatanId),
    aktifIdx: index("tenant_desa_status_aktif_idx").on(table.statusAktif),
  })
);