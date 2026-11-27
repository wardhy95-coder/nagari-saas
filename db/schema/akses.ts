import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  pgEnum,
  index,
  unique,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tenantDesa } from "./tenant";

export const jenisPeranEnum = pgEnum("jenis_peran_enum", [
  // Internal Desa
  "WALI_NAGARI",
  "SEKRETARIS",
  "KAUR",
  "KEPALA_JORONG",
  "OPERATOR",
  // Agregat B2G
  "SUPER_ADMIN_NASIONAL",
  "ADMIN_PROVINSI",
  "ADMIN_KABUPATEN_KOTA",
  "ADMIN_KECAMATAN",
]);

/**
 * PERAN
 * Terikat pada satu tenant (kecuali agregat B2G yang bisa di-tenant null untuk super admin)
 */
export const peran = pgTable(
  "peran",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenantDesa.id, { onDelete: "cascade" }),
    nama: varchar("nama", { length: 100 }).notNull(),
    kode: varchar("kode", { length: 50 }).notNull(),
    jenis: jenisPeranEnum("jenis").notNull(),
    deskripsi: text("deskripsi"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    tenantIdx: index("peran_tenant_id_idx").on(table.tenantId),
    tenantKodeIdx: index("peran_tenant_kode_idx").on(table.tenantId, table.kode),
    uniqueKode: unique("peran_tenant_kode_unique").on(table.tenantId, table.kode),
  })
);

export const izin = pgTable(
  "izin",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    peranId: uuid("peran_id")
      .notNull()
      .references(() => peran.id, { onDelete: "cascade" }),
    resource: varchar("resource", { length: 100 }).notNull(),
    action: varchar("action", { length: 50 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    peranIdx: index("izin_peran_id_idx").on(table.peranId),
    uniqueResourceAction: unique("izin_peran_resource_action_unique").on(
      table.peranId,
      table.resource,
      table.action
    ),
  })
);

/**
 * PENGGUNA
 * auth_user_id menghubungkan ke tabel `user` milik better-auth.
 * email digunakan sebagai kunci pencarian login.
 */
export const pengguna = pgTable(
  "pengguna",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenantDesa.id, { onDelete: "cascade" }),
    authUserId: uuid("auth_user_id").references(() => require("./auth-schema").user.id, {
      onDelete: "cascade",
    }),
    email: varchar("email", { length: 255 }).notNull().unique(),
    namaLengkap: varchar("nama_lengkap", { length: 255 }).notNull(),
    peranId: uuid("peran_id")
      .notNull()
      .references(() => peran.id),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => ({
    tenantIdx: index("pengguna_tenant_id_idx").on(table.tenantId),
    tenantEmailIdx: index("pengguna_tenant_email_idx").on(table.tenantId, table.email),
    tenantPeranIdx: index("pengguna_tenant_peran_id_idx").on(table.tenantId, table.peranId),
    authUserIdx: index("pengguna_auth_user_id_idx").on(table.authUserId),
  })
);