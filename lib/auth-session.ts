import { cookies, headers } from "next/headers";
import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import { db } from "@/db/index";
import { eq } from "drizzle-orm";
import { pengguna } from "@/db/schema/akses";
import { logAktivitas } from "@/db/schema/log";
import type { Permission } from "@/lib/rbac";
import { hasPermission, PERAN_AGREGAT } from "@/lib/rbac";
import { isLocalSuperadminMode } from "@/lib/superadmin-mode";

/**
 * Ambil session pengguna saat ini di Server Component / Server Action.
 * Mengembalikan null jika tidak terautentikasi.
 */
export async function getCurrentSession() {
  const cookieStore = await cookies();
  return await auth.api.getSession({
    headers: {
      cookie: cookieStore.toString(),
    },
  });
}

/**
 * Ambil data session yang telah divalidasi.
 * Lempar Error jika tidak ada session (digunakan oleh requireAuth).
 */
export async function requireSession() {
  const session = await getCurrentSession();
  if (!session?.session || !session.user) {
    throw new Error("UNAUTHENTICATED: Sesi tidak valid atau kedaluwarsa.");
  }
  return session;
}

/**
 * Server Action Helper: requireAuth(permission)
 *
 * 1. Memvalidasi session Better Auth.
 * 2. Mencocokkan pengguna dengan tabel `pengguna` (tenant_id + peran).
 * 3. Memastikan tenant_id dari session sesuai dengan x-tenant-id header (middleware).
 * 4. Memeriksa RBAC permission.
 * 5. Jika berlalu, mengembalikan { user, pengguna, tenantId, role }.
 *
 * Digunakan di awal setiap Server Action yang membutuhkan otorisasi.
 */
export async function requireAuth(
  permission: Permission,
  options?: { tenantOverrideId?: string | null }
) {
  const headerStore = await headers();
  const tenantIdHeader = headerStore.get("x-tenant-id");

  const session = await requireSession();
  const authUser = session.user;
  const authUserId = authUser.id;

  // Cari data pengguna aplikasi terhubung dengan better-auth user
  const [penggunaData] = await db
    .select()
    .from(pengguna)
    .where(eq(pengguna.authUserId, authUserId))
    .limit(1);

  if (!penggunaData || !penggunaData.isActive) {
    throw new Error("FORBIDDEN: Akun tidak ditemukan atau tidak aktif.");
  }

  const tenantId = penggunaData.tenantId;
  const role = (session.user as any).role as string | undefined;
  const isSuperAdmin = role === PERAN_AGREGAT.SUPER_ADMIN_NASIONAL;

  // Tentukan tenantId efektif yang akan digunakan
  let effectiveTenantId = tenantId;

  // Jika superadmin dalam mode lokal dan memberikan tenantOverrideId,
  // gunakan tenant target untuk konteks operasi (cross-tenant testing).
  if (isSuperAdmin && isLocalSuperadminMode({ headers: headerStore })) {
    if (options?.tenantOverrideId) {
      effectiveTenantId = options.tenantOverrideId;
    }
    // Superadmin dalam mode lokal dikecualikan dari pengecekan cocoknya
    // header x-tenant-id dengan tenantId pengguna (platform).
  } else {
    // Validasi isolasi tenant untuk user biasa (bukan superadmin mode lokal)
    if (tenantIdHeader && tenantIdHeader !== tenantId) {
      throw new Error("FORBIDDEN: Akses lintas tenant tidak diizinkan.");
    }
  }

  // Cek RBAC permission
  if (!role || !hasPermission(role as any, permission)) {
    throw new Error(
      `FORBIDDEN: Role ${role ?? "tidak diketahui"} tidak memiliki izin ${permission}.`
    );
  }

  return {
    user: authUser,
    pengguna: penggunaData,
    tenantId: effectiveTenantId,
    role,
    isSuperAdmin,
  };
}

/**
 * Tulis event ke log_aktivitas (append-only).
 * Wajib dipanggil dalam transaksi yang sudah SET LOCAL app.current_tenant_id.
 */
export async function logActivity(args: {
  tenantId: string;
  userId?: string | null;
  actorRole: string;
  eventType: any;
  targetTable?: string | null;
  targetId?: string | null;
  oldValues?: any;
  newValues?: any;
  ipAddress?: string | null;
  userAgent?: string | null;
}) {
  const headerStore = await headers();
  return await db.insert(logAktivitas).values({
    tenantId: args.tenantId,
    userId: args.userId ?? null,
    actorRole: args.actorRole,
    eventType: args.eventType,
    targetTable: args.targetTable ?? null,
    targetId: args.targetId ?? null,
    oldValues: args.oldValues ?? null,
    newValues: args.newValues ?? null,
    ipAddress: args.ipAddress ?? headerStore.get("x-forwarded-for") ?? null,
    userAgent: args.userAgent ?? headerStore.get("user-agent") ?? null,
  });
}

/**
 * Handler Next.js untuk rute Better Auth (/api/auth/*).
 * Dipakai di app/api/auth/[...better-auth]/route.ts
 */
export const authHandler = toNextJsHandler(auth);