import { db } from "@/db/index";
import { withTenant } from "@/db/tenant";
import { eq, and } from "drizzle-orm";
import {
  tenantDesa,
  peran,
  izin,
  pengguna,
  logAktivitas,
} from "@/db/schema";
import { user as authUser, account as authAccount } from "@/db/schema/auth-schema";
import { hashPassword as authHashPassword } from "better-auth/crypto";
import { PERMISSION } from "@/lib/rbac";

const SUPERADMIN_EMAIL = process.env.SUPERADMIN_EMAIL || "superadmin@local.test";
const SUPERADMIN_PASSWORD = process.env.SUPERADMIN_PASSWORD || "superadmin123";
const SUPERADMIN_NAME = process.env.SUPERADMIN_NAME || "Super Admin Lokal";
const PLATFORM_TENANT_SLUG = process.env.PLATFORM_TENANT_SLUG || "platform";
const PLATFORM_TENANT_NAME = process.env.PLATFORM_TENANT_NAME || "Platform Nasional";
const PLATFORM_KODE_KEMENDAGRI = process.env.PLATFORM_KODE_KEMENDAGRI || "0000000000";

async function hashPassword(password: string): Promise<string> {
  return await authHashPassword(password);
}

async function main() {
  if (
    process.env.NODE_ENV === "production" &&
    !process.env.ALLOW_LOCAL_SUPERADMIN
  ) {
    throw new Error(
      "Superadmin seed dinonaktifkan di production. " +
        "Set ALLOW_LOCAL_SUPERADMIN=true jika memang diperlukan."
    );
  }

  console.log("🔐 Memulai seed superadmin lokal...");
  console.log("");

  const [platformTenant] = await db
    .insert(tenantDesa)
    .values({
      kodeKemendagri: PLATFORM_KODE_KEMENDAGRI,
      jenisEntitas: "DESA",
      nama: PLATFORM_TENANT_NAME,
      slugSubdomain: PLATFORM_TENANT_SLUG,
      customLabels: {
        entitas: "Platform",
        kepala: "Super Admin Nasional",
        sub_wilayah: "Wilayah",
      },
      metodeTtdDefault: "MANUAL_BASAH",
      konfigurasiTtd: {},
      statusAktif: true,
    })
    .onConflictDoNothing({
      target: [tenantDesa.kodeKemendagri, tenantDesa.slugSubdomain],
    })
    .returning();

  const platformTenantId =
    platformTenant?.id ??
    (
      await db
        .select()
        .from(tenantDesa)
        .where(eq(tenantDesa.slugSubdomain, PLATFORM_TENANT_SLUG))
        .limit(1)
    )[0].id;

  console.log(`   ✅ Platform tenant: ${PLATFORM_TENANT_NAME} (${PLATFORM_TENANT_SLUG})`);

  await withTenant(platformTenantId, async (tx) => {
    // --- 3a. Role SUPER_ADMIN_NASIONAL ---
    const [existingRole] = await tx
      .select()
      .from(peran)
      .where(
        and(
          eq(peran.tenantId, platformTenantId),
          eq(peran.kode, "SUPER_ADMIN_NASIONAL")
        )
      )
      .limit(1);

    let peranId: string;
    if (existingRole) {
      peranId = existingRole.id;
    } else {
      const [created] = await tx
        .insert(peran)
        .values({
          tenantId: platformTenantId,
          nama: "Super Admin Nasional",
          kode: "SUPER_ADMIN_NASIONAL",
          jenis: "SUPER_ADMIN_NASIONAL",
          deskripsi:
            "Akses penuh lintas tenant untuk administrasi platform dan desa/nagari",
        })
        .returning();
      peranId = created.id;
    }

    // --- 3b. Izin: berikan SEMUA permission ke superadmin ---
    const allPermissions = Object.values(PERMISSION);
    for (const perm of allPermissions) {
      const [resource, action] = perm.split(":");
      await tx
        .insert(izin)
        .values({
          peranId,
          resource,
          action,
        })
        .onConflictDoNothing({
          target: [izin.peranId, izin.resource, izin.action],
        });
    }
    console.log(
      `   ✅ Peran SUPER_ADMIN_NASIONAL (${allPermissions.length} izin)`
    );

    // --- 3c. Better Auth user + account (bcrypt hash, tidak plaintext) ---
    const hashedPassword = await hashPassword(SUPERADMIN_PASSWORD);

    const [existingUser] = await db
      .select()
      .from(authUser)
      .where(eq(authUser.email, SUPERADMIN_EMAIL))
      .limit(1);

    let userId: string;
    let userCreated = false;

    if (existingUser) {
      userId = existingUser.id;
      if (existingUser.name !== SUPERADMIN_NAME) {
        await db
          .update(authUser)
          .set({ name: SUPERADMIN_NAME, role: "SUPER_ADMIN_NASIONAL", tenantId: platformTenantId })
          .where(eq(authUser.id, userId));
      }
      await db
        .update(authAccount)
        .set({ password: hashedPassword, providerId: "credential", accountId: userId })
        .where(eq(authAccount.userId, userId));
      console.log(`   ✅ User Better Auth diperbarui: ${SUPERADMIN_EMAIL}`);
    } else {
      const [createdUser] = await db
        .insert(authUser)
        .values({
          email: SUPERADMIN_EMAIL,
          emailVerified: true,
          name: SUPERADMIN_NAME,
          role: "SUPER_ADMIN_NASIONAL",
          tenantId: platformTenantId,
        })
        .returning();
      userId = createdUser.id;
      userCreated = true;

      await db.insert(authAccount).values({
        accountId: userId,
        providerId: "credential",
        userId: userId,
        password: hashedPassword,
      });
      console.log(`   ✅ User Better Auth dibuat: ${SUPERADMIN_EMAIL}`);
    }

    // --- 3d. Tabel pengguna (aplikasi) ---
    const [existingPengguna] = await tx
      .select()
      .from(pengguna)
      .where(eq(pengguna.authUserId, userId))
      .limit(1);

    let penggunaRow: { id: string };
    if (existingPengguna) {
      const [updated] = await tx
        .update(pengguna)
        .set({
          tenantId: platformTenantId,
          peranId,
          email: SUPERADMIN_EMAIL,
          namaLengkap: SUPERADMIN_NAME,
          isActive: true,
          deletedAt: null,
        })
        .where(eq(pengguna.id, existingPengguna.id))
        .returning();
      penggunaRow = updated;
      console.log(`   ✅ Pengguna aplikasi diperbarui: ${SUPERADMIN_EMAIL}`);
    } else {
      const [created] = await tx
        .insert(pengguna)
        .values({
          tenantId: platformTenantId,
          authUserId: userId,
          email: SUPERADMIN_EMAIL,
          namaLengkap: SUPERADMIN_NAME,
          peranId,
          isActive: true,
        })
        .returning();
      penggunaRow = created;
      console.log(`   ✅ Pengguna aplikasi dibuat: ${SUPERADMIN_EMAIL}`);
    }

    // --- 3e. Log aktivitas (tanpa data sensitif/rahasia) ---
    await tx.insert(logAktivitas).values({
      tenantId: platformTenantId,
      userId: penggunaRow.id,
      actorRole: "SUPER_ADMIN_NASIONAL",
      eventType: "SEED_SUPERADMIN" as any,
      targetTable: "pengguna",
      targetId: userId,
      oldValues: null,
      newValues: {
        email: SUPERADMIN_EMAIL,
        role: "SUPER_ADMIN_NASIONAL",
        tenantSlug: PLATFORM_TENANT_SLUG,
        action: userCreated ? "CREATE" : "UPDATE",
      },
      ipAddress: null,
      userAgent: "seed-superadmin-script",
    });

    console.log("   ✅ Log aktivitas dicatat");
  });

  console.log("");
  console.log("✅ Seed superadmin selesai!");
  console.log(`   Email:    ${SUPERADMIN_EMAIL}`);
  console.log(`   Password: ${SUPERADMIN_PASSWORD}`);
  console.log(`   Tenant:   ${PLATFORM_TENANT_NAME} (${PLATFORM_TENANT_SLUG})`);
  console.log(`   Route:    /superadmin`);
}

main().catch((err) => {
  console.error("❌ Seed superadmin gagal:");
  console.error(err);
  process.exit(1);
});