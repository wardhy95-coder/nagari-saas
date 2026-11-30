import {
  pgTable,
  uuid,
  varchar,
  text,
  jsonb,
  timestamp,
  inet,
  pgEnum,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const eventLogEnum = pgEnum("event_log_enum", [
  "DECRYPT_NIK",
  "VIEW_NIK_FULL",
  "EXPORT_EXCEL_PENDUDUK",
  "IMPORT_EXCEL_PENDUDUK",
  "TERBIT_SURAT",
  "MUTASI_PENDUDUK",
  "LOGIN",
  "LOGOUT",
  "UPDATE_PROFIL",
  "CREATE_PENDUDUK",
  "UPDATE_PENDUDUK",
  "DELETE_PENDUDUK",
  "SEED_MASTER",
  "SEED_SUPERADMIN",
  "CREATE_DRAFT",
  "UPDATE_SURAT",
  "DELETE_SURAT",
  "APPROVE_SURAT",
  "PRINT_PDF",
  "SUBMIT_SURAT",
  "CHECK_SURAT",
  "REJECT_SURAT",
]);

/**
 * LOG AKTIVITAS
 * Append-only, partisi waktu (created_at).
 * Tidak ada izin UPDATE/DELETE pada tabel ini (diterapkan di SQL migration).
 */
export const logAktivitas = pgTable(
  "log_aktivitas",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    tenantId: uuid("tenant_id").notNull(),
    userId: uuid("user_id").references(() => require("./akses").pengguna.id, {
      onDelete: "set null",
    }),
    actorRole: varchar("actor_role", { length: 100 }).notNull(),
    eventType: eventLogEnum("event_type").notNull(),
    targetTable: varchar("target_table", { length: 100 }),
    targetId: uuid("target_id"),
    oldValues: jsonb("old_values"),
    newValues: jsonb("new_values"),
    ipAddress: inet("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    tenantCreatedIdx: index("log_aktivitas_tenant_created_idx").on(table.tenantId, table.createdAt),
    userIdx: index("log_aktivitas_user_id_idx").on(table.userId),
    eventIdx: index("log_aktivitas_event_type_idx").on(table.eventType),
  })
);