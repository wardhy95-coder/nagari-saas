import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * WILAYAH NASIONAL (Kemendagri)
 * Tidak memiliki tenant_id (kecualian Aturan #2).
 * Kode resmi: provinsi (2 digit), kabupaten_kota (4 digit), kecamatan (6 digit).
 */

export const provinsi = pgTable(
  "provinsi",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    kodeProvinsi: varchar("kode_provinsi", { length: 2 }).notNull().unique(),
    nama: varchar("nama", { length: 100 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    kodeIdx: index("provinsi_kode_idx").on(table.kodeProvinsi),
  })
);

export const kabupatenKota = pgTable(
  "kabupaten_kota",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    provinsiId: uuid("provinsi_id")
      .notNull()
      .references(() => provinsi.id),
    kodeKabupatenKota: varchar("kode_kabupaten_kota", { length: 4 }).notNull(),
    nama: varchar("nama", { length: 100 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    provinsiIdx: index("kabupaten_kota_provinsi_id_idx").on(table.provinsiId),
    kodeIdx: index("kabupaten_kota_kode_idx").on(table.kodeKabupatenKota),
  })
);

export const kecamatan = pgTable(
  "kecamatan",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    kabupatenKotaId: uuid("kabupaten_kota_id")
      .notNull()
      .references(() => kabupatenKota.id),
    kodeKecamatan: varchar("kode_kecamatan", { length: 6 }).notNull(),
    nama: varchar("nama", { length: 100 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    kabupatenIdx: index("kecamatan_kabupaten_id_idx").on(table.kabupatenKotaId),
    kodeIdx: index("kecamatan_kode_idx").on(table.kodeKecamatan),
  })
);