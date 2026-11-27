import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  pgEnum,
  index,
  unique,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tenantDesa } from "./tenant";

export const jenisSubWilayahEnum = pgEnum("jenis_sub_wilayah_enum", [
  "JORONG",
  "KORONG",
  "DUSUN",
  "RW",
  "RT",
]);

export const subWilayah = pgTable(
  "sub_wilayah",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenantDesa.id, { onDelete: "cascade" }),
    nama: varchar("nama", { length: 100 }).notNull(),
    kode: varchar("kode", { length: 20 }),
    jenis: jenisSubWilayahEnum("jenis").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    tenantIdx: index("sub_wilayah_tenant_id_idx").on(table.tenantId),
    tenantNamaIdx: index("sub_wilayah_tenant_nama_idx").on(table.tenantId, table.nama),
    tenantJenisIdx: index("sub_wilayah_tenant_jenis_idx").on(table.tenantId, table.jenis),
  })
);

export const rw = pgTable(
  "rw",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenantDesa.id, { onDelete: "cascade" }),
    subWilayahId: uuid("sub_wilayah_id").references(() => subWilayah.id, {
      onDelete: "set null",
    }),
    nomorRw: varchar("nomor_rw", { length: 10 }).notNull(),
    nama: varchar("nama", { length: 100 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    tenantIdx: index("rw_tenant_id_idx").on(table.tenantId),
    tenantSubIdx: index("rw_tenant_sub_wilayah_id_idx").on(table.tenantId, table.subWilayahId),
    tenantNomorIdx: index("rw_tenant_nomor_rw_idx").on(table.tenantId, table.nomorRw),
    uniqueNomor: unique("rw_tenant_nomor_rw_unique").on(table.tenantId, table.nomorRw),
  })
);

export const rt = pgTable(
  "rt",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenantDesa.id, { onDelete: "cascade" }),
    rwId: uuid("rw_id")
      .notNull()
      .references(() => rw.id, { onDelete: "cascade" }),
    nomorRt: varchar("nomor_rt", { length: 10 }).notNull(),
    nama: varchar("nama", { length: 100 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    tenantIdx: index("rt_tenant_id_idx").on(table.tenantId),
    tenantRwIdx: index("rt_tenant_rw_id_idx").on(table.tenantId, table.rwId),
    tenantNomorIdx: index("rt_tenant_nomor_rt_idx").on(table.tenantId, table.nomorRt),
    uniqueNomor: unique("rt_tenant_rw_nomor_rt_unique").on(table.tenantId, table.rwId, table.nomorRt),
  })
);