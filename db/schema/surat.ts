import {
  pgTable,
  uuid,
  varchar,
  text,
  jsonb,
  timestamp,
  pgEnum,
  index,
  unique,
  smallint,
  integer,
  boolean,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tenantDesa } from "./tenant";
import { penduduk } from "./penduduk";

export const jenisSuratKlasifikasiEnum = pgEnum("jenis_surat_klasifikasi", [
  "SK_KETERANGAN_DOMISILI",
  "SK_KETERANGAN_KAWIN",
  "SK_KETERANGAN_MENINGGAL",
  "SK_KETERANGAN_PENDAPATAN",
  "SK_KETERANGAN_TIDAK_MAMPU",
  "SK_KETERANGAN_USAHA",
  "LAINNYA",
]);

export const statusSuratEnum = pgEnum("status_surat_enum", [
  "DRAFT",
  "MENUNGGU_PERIKSA",
  "MENUNGGU_TTD",
  "SELESAI",
  "DITOLAK",
]);

export const metodeTtdSuratEnum = pgEnum("metode_ttd_surat_enum", [
  "MANUAL_BASAH",
  "INTERNAL_QR",
  "PSRE_CERTIFIED",
]);

export const jenisSurat = pgTable(
  "jenis_surat",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenantDesa.id, { onDelete: "cascade" }),
    kodeKlasifikasi: varchar("kode_klasifikasi", { length: 10 }).notNull(),
    nama: varchar("nama", { length: 100 }).notNull(),
    deskripsi: text("deskripsi"),
    formatNomor: varchar("format_nomor", { length: 100 }),
    syaratDokumen: jsonb("syarat_dokumen").notNull().default(sql`'[]'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    tenantIdx: index("jenis_surat_tenant_id_idx").on(table.tenantId),
    tenantKodeIdx: index("jenis_surat_tenant_kode_idx").on(table.tenantId, table.kodeKlasifikasi),
    uniqueKode: unique("jenis_surat_tenant_kode_unique").on(table.tenantId, table.kodeKlasifikasi),
  })
);

export const templateSurat = pgTable(
  "template_surat",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenantDesa.id, { onDelete: "cascade" }),
    jenisSuratId: uuid("jenis_surat_id")
      .notNull()
      .references(() => jenisSurat.id, { onDelete: "cascade" }),
    kodeKlasifikasi: varchar("kode_klasifikasi", { length: 10 }),
    namaTemplate: varchar("nama_template", { length: 100 }).notNull(),
    kontenTemplate: text("konten_template"),
    fileUrl: text("file_url"), // Cloudflare R2
    variabelJson: jsonb("variabel_json").notNull().default(sql`'[]'::jsonb`),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    tenantIdx: index("template_surat_tenant_id_idx").on(table.tenantId),
    tenantJenisIdx: index("template_surat_tenant_jenis_surat_id_idx").on(table.tenantId, table.jenisSuratId),
  })
);

export const counterSurat = pgTable(
  "counter_surat",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenantDesa.id, { onDelete: "cascade" }),
    kodeKlasifikasi: varchar("kode_klasifikasi", { length: 10 }).notNull(),
    tahun: smallint("tahun").notNull(),
    counter: integer("counter").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    tenantIdx: index("counter_surat_tenant_id_idx").on(table.tenantId),
    tenantKodeTahunIdx: index("counter_surat_tenant_kode_tahun_idx").on(table.tenantId, table.kodeKlasifikasi, table.tahun),
    uniqueKodeTahun: unique("counter_surat_tenant_kode_tahun_unique").on(table.tenantId, table.kodeKlasifikasi, table.tahun),
  })
);

export const suratKeluar = pgTable(
  "surat_keluar",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenantDesa.id, { onDelete: "cascade" }),
    jenisSuratId: uuid("jenis_surat_id")
      .notNull()
      .references(() => jenisSurat.id),
    pendudukId: uuid("penduduk_id").references(() => penduduk.id, {
      onDelete: "set null",
    }),
    nomorSurat: varchar("nomor_surat", { length: 50 }).notNull(),
    tanggalSurat: varchar("tanggal_surat", { length: 10 }).notNull(),
    keperluan: text("keperluan"),
    dataTambahan: jsonb("data_tambahan").notNull().default(sql`'{}'::jsonb`),
    dataSnapshot: jsonb("data_snapshot").notNull().default(sql`'{}'::jsonb`),
    qrToken: uuid("qr_token").notNull().default(sql`gen_random_uuid()`),
    documentHash: varchar("document_hash", { length: 64 }),
    metodeTtd: metodeTtdSuratEnum("metode_ttd").notNull(),
    status: statusSuratEnum("status").notNull().default("DRAFT"),
    pejabatId: uuid("pejabat_id"),
    approvedBy: uuid("approved_by"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    fileUrl: text("file_url"), // Cloudflare R2 PDF
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => ({
    tenantIdx: index("surat_keluar_tenant_id_idx").on(table.tenantId),
    tenantNomorIdx: index("surat_keluar_tenant_nomor_surat_idx").on(table.tenantId, table.nomorSurat),
    tenantQrIdx: index("surat_keluar_tenant_qr_token_idx").on(table.tenantId, table.qrToken),
    tenantStatusIdx: index("surat_keluar_tenant_status_idx").on(table.tenantId, table.status),
    tenantPendudukIdx: index("surat_keluar_tenant_penduduk_id_idx").on(table.tenantId, table.pendudukId),
  })
);