import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  pgEnum,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tenantDesa } from "./tenant";
import { subWilayah, rw, rt } from "./sub-wilayah";

export const statusHidupEnum = pgEnum("status_hidup_enum", [
  "HIDUP",
  "MENINGGAL",
  "PINDAH",
]);

export const jenisKelaminEnum = pgEnum("jenis_kelamin_enum", [
  "LAKI_LAKI",
  "PEREMPUAN",
]);

export const agamaEnum = pgEnum("agama_enum", [
  "ISLAM",
  "KRISTEN_PROTESTAN",
  "KRISTEN_KATOLIK",
  "HINDU",
  "BUDHA",
  "KONGHUCU",
  "LAINNYA",
]);

export const pendidikanEnum = pgEnum("pendidikan_enum", [
  "TIDAK_SEKOLAH",
  "SD",
  "SMP",
  "SMA",
  "D1",
  "D2",
  "D3",
  "S1",
  "S2",
  "S3",
  "LAINNYA",
]);

export const statusPerkawinanEnum = pgEnum("status_perkawinan_enum", [
  "BELUM_KAWIN",
  "KAWIN",
  "CERAI_HIDUP",
  "CERAI_MATI",
]);

export const hubunganKeluargaEnum = pgEnum("hubungan_keluarga_enum", [
  "KEPALA_KELUARGA",
  "ISTRI_SUAMI",
  "ANAK",
  "MENARA",
  "LAINNYA",
]);

/**
 * KELUARGA
 * no_kk_hash = HMAC-SHA256 (blind index, indexed, unique per tenant)
 * no_kk_encrypted = AES-256-GCM (hanya didekripsi di server saat penerbitan surat)
 */
export const keluarga = pgTable(
  "keluarga",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenantDesa.id, { onDelete: "cascade" }),
    noKkHash: varchar("no_kk_hash", { length: 64 }).notNull(),
    noKkEncrypted: text("no_kk_encrypted").notNull(),
    noKkMasked: varchar("no_kk_masked", { length: 20 }),
    alamat: text("alamat"),
    rtId: uuid("rt_id").references(() => rt.id, { onDelete: "set null" }),
    rwId: uuid("rw_id").references(() => rw.id, { onDelete: "set null" }),
    subWilayahId: uuid("sub_wilayah_id").references(() => subWilayah.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => ({
    tenantIdx: index("keluarga_tenant_id_idx").on(table.tenantId),
    tenantNokkIdx: index("keluarga_tenant_no_kk_hash_idx").on(table.tenantId, table.noKkHash),
    tenantRtIdx: index("keluarga_tenant_rt_id_idx").on(table.tenantId, table.rtId),
    deletedIdx: index("keluarga_deleted_at_idx").on(table.deletedAt),
  })
);

/**
 * PENDUDUK
 * nik_hash = HMAC-SHA256 (blind index, indexed, unique per tenant)
 * nik_encrypted = AES-256-GCM
 * nik_masked = untuk tampilan UI (130605******0001)
 */
export const penduduk = pgTable(
  "penduduk",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenantDesa.id, { onDelete: "cascade" }),
    keluargaId: uuid("keluarga_id").references(() => keluarga.id, {
      onDelete: "set null",
    }),
    nikHash: varchar("nik_hash", { length: 64 }).notNull(),
    nikEncrypted: text("nik_encrypted").notNull(),
    nikMasked: varchar("nik_masked", { length: 20 }).notNull(),
    namaLengkap: varchar("nama_lengkap", { length: 255 }).notNull(),
    jenisKelamin: jenisKelaminEnum("jenis_kelamin").notNull(),
    tempatLahir: varchar("tempat_lahir", { length: 100 }),
    tanggalLahir: varchar("tanggal_lahir", { length: 10 }), // stored as ISO string
    agama: agamaEnum("agama"),
    pendidikan: pendidikanEnum("pendidikan"),
    pekerjaan: text("pekerjaan"),
    statusPerkawinan: statusPerkawinanEnum("status_perkawinan"),
    hubunganKeluarga: hubunganKeluargaEnum("hubungan_keluarga"),
    suku: varchar("suku", { length: 100 }),
    rtId: uuid("rt_id").references(() => rt.id, { onDelete: "set null" }),
    rwId: uuid("rw_id").references(() => rw.id, { onDelete: "set null" }),
    subWilayahId: uuid("sub_wilayah_id").references(() => subWilayah.id, {
      onDelete: "set null",
    }),
    statusHidup: statusHidupEnum("status_hidup").notNull().default("HIDUP"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => ({
    tenantIdx: index("penduduk_tenant_id_idx").on(table.tenantId),
    tenantNikIdx: index("penduduk_tenant_nik_hash_idx").on(table.tenantId, table.nikHash),
    tenantKeluargaIdx: index("penduduk_tenant_keluarga_id_idx").on(table.tenantId, table.keluargaId),
    tenantStatusIdx: index("penduduk_tenant_status_hidup_idx").on(table.tenantId, table.statusHidup),
    tenantRtIdx: index("penduduk_tenant_rt_id_idx").on(table.tenantId, table.rtId),
    tenantRwIdx: index("penduduk_tenant_rw_id_idx").on(table.tenantId, table.rwId),
    tenantSubWilayahIdx: index("penduduk_tenant_sub_wilayah_id_idx").on(table.tenantId, table.subWilayahId),
    deletedIdx: index("penduduk_deleted_at_idx").on(table.deletedAt),
  })
);

export const mutasiPenduduk = pgTable(
  "mutasi_penduduk",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenantDesa.id, { onDelete: "cascade" }),
    pendudukId: uuid("penduduk_id")
      .notNull()
      .references(() => penduduk.id, { onDelete: "cascade" }),
    jenisMutasi: varchar("jenis_mutasi", { length: 50 }).notNull(),
    tanggalMutasi: varchar("tanggal_mutasi", { length: 10 }).notNull(),
    alamatAsal: text("alamat_asal"),
    alamatTujuan: text("alamat_tujuan"),
    keterangan: text("keterangan"),
    buktiFileUrl: varchar("bukti_file_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    tenantIdx: index("mutasi_penduduk_tenant_id_idx").on(table.tenantId),
    tenantPendudukIdx: index("mutasi_penduduk_tenant_penduduk_id_idx").on(table.tenantId, table.pendudukId),
    tanggalIdx: index("mutasi_penduduk_tanggal_mutasi_idx").on(table.tanggalMutasi),
  })
);