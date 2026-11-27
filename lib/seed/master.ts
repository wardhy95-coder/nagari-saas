import { db } from "@/db/index";
import { withTenant } from "@/db/tenant";
import { eq, and, isNull, sql } from "drizzle-orm";
import {
  provinsi,
  kabupatenKota,
  kecamatan,
  tenantDesa,
  subWilayah,
  peran,
  izin,
  pengguna,
  keluarga,
  penduduk,
  jenisSurat,
  counterSurat,
  logAktivitas,
  user as authUser,
  account as authAccount,
} from "@/db/schema";
import {
  hashIdentifier,
  encryptPII,
  maskNik,
} from "@/lib/crypto";
import {
  UWC_PROVINSI,
  UWC_KABUPATEN,
  UWC_KECAMATAN,
  UWC_TENANT,
  UWC_JORONG,
  UWC_PERAN,
  UWC_PENGUNGGAH,
  UWC_KELOMPOK_KELUARGA,
  UWC_JENIS_SURAT,
} from "./data/uwc";
import { createAuthUserAccount } from "./helpers";

async function main() {
  // ========================================================================
  // 1. Validasi environment variables
  // ========================================================================
  const databaseUrl = process.env.DATABASE_URL;
  const encryptionKey = process.env.PII_ENCRYPTION_KEY;
  const hmacKey = process.env.PII_HMAC_KEY;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL belum diatur di .env");
  }
  if (!encryptionKey || !hmacKey) {
    throw new Error(
      "PII_ENCRYPTION_KEY dan PII_HMAC_KEY wajib diisi di .env (lihat .env.example)"
    );
  }

  console.log("🌱 Memulai seed master...");
  console.log("");

  // ========================================================================
  // 2. Fase 1: Wilayah Nasional (tidak butuh konteks tenant)
  //    provinsi -> kabupaten_kota -> kecamatan
  // ========================================================================
  console.log("📍 [Fase 1] Membuat wilayah nasional...");

  const [provinsiRow] = await db
    .insert(provinsi)
    .values({
      kodeProvinsi: UWC_PROVINSI.kodeProvinsi,
      nama: UWC_PROVINSI.nama,
    })
    .onConflictDoNothing({
      target: provinsi.kodeProvinsi,
    })
    .returning();

  const provinsiId =
    provinsiRow?.id ??
    (await db
      .select()
      .from(provinsi)
      .where(eq(provinsi.kodeProvinsi, UWC_PROVINSI.kodeProvinsi))
      .limit(1))[0].id;
  const [kabupatenRow] = await db
    .insert(kabupatenKota)
    .values({
      provinsiId,
      kodeKabupatenKota: UWC_KABUPATEN.kodeKabupatenKota,
      nama: UWC_KABUPATEN.nama,
    })
    .onConflictDoNothing({
      target: kabupatenKota.kodeKabupatenKota,
    })
    .returning();

  const kabupatenId =
    kabupatenRow?.id ??
    (await db
      .select()
      .from(kabupatenKota)
      .where(eq(kabupatenKota.kodeKabupatenKota, UWC_KABUPATEN.kodeKabupatenKota))
      .limit(1))[0].id;

  const [kecamatanRow] = await db
    .insert(kecamatan)
    .values({
      kabupatenKotaId: kabupatenId,
      kodeKecamatan: UWC_KECAMATAN.kodeKecamatan,
      nama: UWC_KECAMATAN.nama,
    })
    .onConflictDoNothing({
      target: kecamatan.kodeKecamatan,
    })
    .returning();

  const kecamatanId =
    kecamatanRow?.id ??
    (await db
      .select()
      .from(kecamatan)
      .where(eq(kecamatan.kodeKecamatan, UWC_KECAMATAN.kodeKecamatan))
      .limit(1))[0].id;

  console.log("   ✅ Provinsi:", UWC_PROVINSI.nama);
  console.log("   ✅ Kabupaten:", UWC_KABUPATEN.nama);
  console.log("   ✅ Kecamatan:", UWC_KECAMATAN.nama);
  console.log("");

  // ========================================================================
  // 3. Fase 2: Tenant Desa
  // ========================================================================
  console.log("🏘️  [Fase 2] Membuat tenant desa...");

  const [tenantRow] = await db
    .insert(tenantDesa)
    .values({
      kodeKemendagri: UWC_TENANT.kodeKemendagri,
      jenisEntitas: UWC_TENANT.jenisEntitas,
      nama: UWC_TENANT.nama,
      slugSubdomain: UWC_TENANT.slugSubdomain,
      kecamatanId,
      customLabels: UWC_TENANT.customLabels,
      metodeTtdDefault: UWC_TENANT.metodeTtdDefault,
      konfigurasiTtd: UWC_TENANT.konfigurasiTtd,
      statusAktif: UWC_TENANT.statusAktif,
    })
    .onConflictDoNothing({
      target: [tenantDesa.kodeKemendagri, tenantDesa.slugSubdomain],
    })
    .returning();

  const tenantId =
    tenantRow?.id ??
    (await db
      .select()
      .from(tenantDesa)
      .where(eq(tenantDesa.slugSubdomain, UWC_TENANT.slugSubdomain))
      .limit(1))[0].id;

  console.log("   ✅ Tenant:", UWC_TENANT.nama, "(", tenantId, ")");
  console.log("   ✅ Slug:", UWC_TENANT.slugSubdomain);
  console.log("   ✅ Metode TTD:", UWC_TENANT.metodeTtdDefault);
  console.log("");

  // ========================================================================
  // 4. Fase 3: Semua data dengan konteks tenant (RLS)
  // ========================================================================
  console.log("📦 [Fase 3] Membuat data dengan konteks tenant (RLS)...");

  await withTenant(tenantId, async (tx) => {
    // ------------------------------------------------------------------
    // 4a. Sub-wilayah (Jorong)
    // ------------------------------------------------------------------
    console.log("   - Sub-wilayah (Jorong)...");
    const jorongMap = new Map<string, string>();
    for (const j of UWC_JORONG) {
      const [existing] = await tx
        .select()
        .from(subWilayah)
        .where(
          and(
            eq(subWilayah.tenantId, tenantId),
            eq(subWilayah.nama, j.nama)
          )
        )
        .limit(1);

      let jorongId: string;
      if (existing) {
        jorongId = existing.id;
      } else {
        const [created] = await tx
          .insert(subWilayah)
          .values({
            tenantId,
            nama: j.nama,
            kode: j.kode,
            jenis: j.jenis,
          })
          .returning();
        jorongId = created.id;
      }
      jorongMap.set(j.nama, jorongId);
    }
    // ------------------------------------------------------------------
    // 4b. Peran & Izin
    // ------------------------------------------------------------------
    console.log("   - Peran & izin...");
    const peranMap = new Map<string, string>();

    const rolePermissions: Record<string, { resource: string; action: string }[]> =
      {
        WALI_NAGARI: [
          { resource: "penduduk", action: "read" },
          { resource: "penduduk", action: "create" },
          { resource: "penduduk", action: "update" },
          { resource: "penduduk", action: "delete" },
          { resource: "penduduk", action: "decrypt_nik" },
          { resource: "penduduk", action: "export_excel" },
          { resource: "surat", action: "read" },
          { resource: "surat", action: "create" },
          { resource: "surat", action: "publish" },
          { resource: "surat", action: "delete" },
          { resource: "user", action: "read" },
          { resource: "user", action: "create" },
          { resource: "user", action: "update" },
        ],
        SEKRETARIS: [
          { resource: "penduduk", action: "read" },
          { resource: "penduduk", action: "create" },
          { resource: "penduduk", action: "update" },
          { resource: "penduduk", action: "decrypt_nik" },
          { resource: "surat", action: "read" },
          { resource: "surat", action: "create" },
          { resource: "surat", action: "publish" },
          { resource: "user", action: "read" },
        ],
        KAUR: [
          { resource: "penduduk", action: "read" },
          { resource: "penduduk", action: "create" },
          { resource: "penduduk", action: "update" },
          { resource: "surat", action: "read" },
          { resource: "surat", action: "create" },
          { resource: "surat", action: "publish" },
          { resource: "user", action: "read" },
        ],
        KEPALA_JORONG: [
          { resource: "penduduk", action: "read" },
          { resource: "penduduk", action: "create" },
          { resource: "surat", action: "read" },
          { resource: "surat", action: "create" },
          { resource: "user", action: "read" },
        ],
        OPERATOR: [
          { resource: "penduduk", action: "read" },
          { resource: "penduduk", action: "create" },
          { resource: "penduduk", action: "update" },
          { resource: "surat", action: "read" },
          { resource: "surat", action: "create" },
          { resource: "user", action: "read" },
        ],
      };

    for (const p of UWC_PERAN) {
      const [existing] = await tx
        .select()
        .from(peran)
        .where(
          and(eq(peran.tenantId, tenantId), eq(peran.kode, p.kode))
        )
        .limit(1);

      let peranId: string;
      if (existing) {
        peranId = existing.id;
      } else {
        const [created] = await tx
          .insert(peran)
          .values({
            tenantId,
            nama: p.nama,
            kode: p.kode,
            jenis: p.jenis,
            deskripsi: p.deskripsi,
          })
          .returning();
        peranId = created.id;
      }
      peranMap.set(p.kode, peranId);

      const perms = rolePermissions[p.kode] || [];
      for (const perm of perms) {
        await tx
          .insert(izin)
          .values({
            peranId,
            resource: perm.resource,
            action: perm.action,
          })
          .onConflictDoNothing({
            target: [izin.peranId, izin.resource, izin.action],
          });
      }
    }

    // ------------------------------------------------------------------
    // 4c. Akun Pengguna (Better Auth + tabel pengguna)
    // ------------------------------------------------------------------
    console.log("   - Akun pengguna & Better Auth...");
    const userMap = new Map<string, { userId: string; penggunaId: string }>();
    for (const u of UWC_PENGUNGGAH) {
      const peranId = peranMap.get(u.peranKode);
      if (!peranId) {
        throw new Error(`Peran ${u.peranKode} tidak ditemukan untuk ${u.email}`);
      }

      const { user } = await createAuthUserAccount({
        email: u.email,
        password: u.password,
        name: u.namaLengkap,
      });

      const [existingPengguna] = await tx
        .select()
        .from(pengguna)
        .where(eq(pengguna.authUserId, user.id))
        .limit(1);

      let penggunaId: string;
      if (existingPengguna) {
        penggunaId = existingPengguna.id;
      } else {
        const [createdPengguna] = await tx
          .insert(pengguna)
          .values({
            tenantId,
            authUserId: user.id,
            email: u.email,
            namaLengkap: u.namaLengkap,
            peranId,
            isActive: true,
          })
          .returning();
        penggunaId = createdPengguna.id;
      }

      userMap.set(u.email, { userId: user.id, penggunaId });
      console.log(`     ✅ ${u.email} (${u.peranKode})`);
    }
    // ------------------------------------------------------------------
    // 4d. Keluarga & Penduduk (UU PDP compliant)
    // ------------------------------------------------------------------
    console.log("   - Keluarga & Penduduk...");
    for (const kk of UWC_KELOMPOK_KELUARGA) {
      const noKkHash = hashIdentifier(kk.noKk);
      const noKkEncrypted = encryptPII(kk.noKk);
      const noKkMasked = maskNik(kk.noKk);

      const subWilayahId = jorongMap.get(kk.subWilayahNama);

      const [existingKeluarga] = await tx
        .select()
        .from(keluarga)
        .where(
          and(
            eq(keluarga.tenantId, tenantId),
            eq(keluarga.noKkHash, noKkHash)
          )
        )
        .limit(1);

      let keluargaId: string;
      if (existingKeluarga) {
        keluargaId = existingKeluarga.id;
      } else {
        const [createdKeluarga] = await tx
          .insert(keluarga)
          .values({
            tenantId,
            noKkHash,
            noKkEncrypted,
            noKkMasked,
            alamat: kk.alamat,
            subWilayahId,
          })
          .returning();
        keluargaId = createdKeluarga.id;
      }

      for (const anggota of kk.anggota) {
        const nikHash = hashIdentifier(anggota.nik);
        const nikEncrypted = encryptPII(anggota.nik);
        const nikMasked = maskNik(anggota.nik);

        const [existingPenduduk] = await tx
          .select()
          .from(penduduk)
          .where(
            and(
              eq(penduduk.tenantId, tenantId),
              eq(penduduk.nikHash, nikHash)
            )
          )
          .limit(1);

        if (!existingPenduduk) {
          await tx.insert(penduduk).values({
            tenantId,
            keluargaId,
            nikHash,
            nikEncrypted,
            nikMasked,
            namaLengkap: anggota.namaLengkap,
            jenisKelamin: anggota.jenisKelamin,
            tempatLahir: anggota.tempatLahir,
            tanggalLahir: anggota.tanggalLahir,
            agama: anggota.agama,
            pendidikan: anggota.pendidikan,
            pekerjaan: anggota.pekerjaan,
            statusPerkawinan: anggota.statusPerkawinan,
            hubunganKeluarga: anggota.hubunganKeluarga,
            suku: anggota.suku,
            statusHidup: "HIDUP",
            subWilayahId,
          });
        }
      }
    }
    // ------------------------------------------------------------------
    // 4e. Jenis Surat (8 jenis prioritas MVP)
    // ------------------------------------------------------------------
    console.log("   - Jenis surat (8 prioritas MVP)...");
    for (const js of UWC_JENIS_SURAT) {
      const [existing] = await tx
        .select()
        .from(jenisSurat)
        .where(
          and(
            eq(jenisSurat.tenantId, tenantId),
            eq(jenisSurat.kodeKlasifikasi, js.kodeKlasifikasi)
          )
        )
        .limit(1);

      if (!existing) {
        await tx.insert(jenisSurat).values({
          tenantId,
          kodeKlasifikasi: js.kodeKlasifikasi,
          nama: js.nama,
          formatNomor: js.formatNomor,
          syaratDokumen: js.syaratDokumen,
        });
      }
    }

    // ------------------------------------------------------------------
    // 4f. Counter Surat (tahun dinamis, counter = 0)
    // ------------------------------------------------------------------
    console.log("   - Counter surat (tahun: " + new Date().getFullYear() + ")...");
    const currentYear = new Date().getFullYear();
    for (const js of UWC_JENIS_SURAT) {
      const [existing] = await tx
        .select()
        .from(counterSurat)
        .where(
          and(
            eq(counterSurat.tenantId, tenantId),
            eq(counterSurat.kodeKlasifikasi, js.kodeKlasifikasi),
            eq(counterSurat.tahun, currentYear)
          )
        )
        .limit(1);

      if (!existing) {
        await tx.insert(counterSurat).values({
          tenantId,
          kodeKlasifikasi: js.kodeKlasifikasi,
          tahun: currentYear,
          counter: 0,
        });
      }
    }
    // ------------------------------------------------------------------
    // 4g. Log Aktivitas Seed (append-only, tanpa PII)
    // ------------------------------------------------------------------
    console.log("   - Log aktivitas seed...");
    const waliNagariUser = userMap.get("wali.nagari@ujicoba.id");
    if (waliNagariUser) {
      await tx.insert(logAktivitas).values({
        tenantId,
        userId: waliNagariUser.penggunaId,
        actorRole: "WALI_NAGARI",
        eventType: "SEED_MASTER",
        targetTable: "tenant_desa",
        targetId: tenantId,
        oldValues: null,
        newValues: {
          event: "SEED_MASTER",
          tenantSlug: UWC_TENANT.slugSubdomain,
          note: "Data uji coba awal telah di-seed",
          tahun: currentYear,
        },
        ipAddress: null,
        userAgent: "seed-master-script",
      });
    }
  });

  // ========================================================================
  // 5. Selesai
  // ========================================================================
  console.log("");
  console.log("✅ Seed master selesai!");
  console.log("================================================");
  console.log("📍 Tenant:", UWC_TENANT.nama);
  console.log("🆔 Tenant ID:", tenantId);
  console.log("🌐 Subdomain:", UWC_TENANT.slugSubdomain);
  console.log("🏛️  Kecamatan:", UWC_KECAMATAN.nama);
  console.log("👥 Akun uji coba:");
  for (const u of UWC_PENGUNGGAH) {
    console.log(`     - ${u.email} / ${u.password} (${u.peranKode})`);
  }
  console.log("📄 Jenis surat:", UWC_JENIS_SURAT.length, "jenis");
  console.log("🏘️  Jorong:", UWC_JORONG.length, "jorong");
  console.log(
    "👨‍👩‍👧‍👦 Keluarga:", UWC_KELOMPOK_KELUARGA.length,
    "| Penduduk:",
    UWC_KELOMPOK_KELUARGA.reduce((acc, kk) => acc + kk.anggota.length, 0),
    "orang"
  );
  console.log("================================================");
}

main().catch((err) => {
  console.error("❌ Seed master gagal:");
  console.error(err);
  process.exit(1);
});