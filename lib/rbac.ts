/**
 * RBAC MATRIX - Sistem Digitalisasi Desa / Nagari Multi-Tenant
 *
 * Dua klasifikasi peran:
 * 1. Peran Internal Desa (terikat pada satu tenant_desa)
 * 2. Peran Agregat B2G (lintas tenant, akses agregat tanpa PII kependudukan)
 */

import { isLocalSuperadminMode } from "@/lib/superadmin-mode";

// ---------------------------------------------------------------------------
// ENUM PERAN
// ---------------------------------------------------------------------------
export const PERAN_INTERNAL = {
  WALI_NAGARI: "WALI_NAGARI",
  SEKRETARIS: "SEKRETARIS",
  KAUR: "KAUR",
  KEPALA_JORONG: "KEPALA_JORONG",
  OPERATOR: "OPERATOR",
} as const;

export const PERAN_AGREGAT = {
  SUPER_ADMIN_NASIONAL: "SUPER_ADMIN_NASIONAL",
  ADMIN_PROVINSI: "ADMIN_PROVINSI",
  ADMIN_KABUPATEN_KOTA: "ADMIN_KABUPATEN_KOTA",
  ADMIN_KECAMATAN: "ADMIN_KECAMATAN",
} as const;

export type PeranInternal = (typeof PERAN_INTERNAL)[keyof typeof PERAN_INTERNAL];
export type PeranAgregat = (typeof PERAN_AGREGAT)[keyof typeof PERAN_AGREGAT];
export type Peran = PeranInternal | PeranAgregat;

// ---------------------------------------------------------------------------
// ENUM PERMISSION / IZIN
// ---------------------------------------------------------------------------
export const PERMISSION = {
  // Kependudukan
  PENDUDUK_READ: "penduduk:read",
  PENDUDUK_CREATE: "penduduk:create",
  PENDUDUK_UPDATE: "penduduk:update",
  PENDUDUK_DELETE: "penduduk:delete",
  PENDUDUK_DECRYPT_NIK: "penduduk:decrypt_nik",
  PENDUDUK_EXPORT_EXCEL: "penduduk:export_excel",

  // Surat
  SURAT_READ: "surat:read",
  SURAT_CREATE: "surat:create",
  SURAT_PUBLISH: "surat:publish",
  SURAT_DELETE: "surat:delete",

  // Manajemen User & Peran
  USER_READ: "user:read",
  USER_CREATE: "user:create",
  USER_UPDATE: "user:update",
  USER_DELETE: "user:delete",
  ROLE_MANAGE: "role:manage",

  // Agregat / Laporan Lintas Tenant
  AGREGAT_READ: "agregat:read",
} as const;

export type Permission = (typeof PERMISSION)[keyof typeof PERMISSION];

// ---------------------------------------------------------------------------
// PEMETAAN PERAN -> DAFTAR PERMISSION
// ---------------------------------------------------------------------------
export const ROLE_PERMISSIONS: Record<Peran, Permission[]> = {
  // --- Internal Desa (tidak boleh melihat PII tenant lain) ---
  [PERAN_INTERNAL.WALI_NAGARI]: [
    PERMISSION.PENDUDUK_READ,
    PERMISSION.PENDUDUK_CREATE,
    PERMISSION.PENDUDUK_UPDATE,
    PERMISSION.PENDUDUK_DELETE,
    PERMISSION.PENDUDUK_DECRYPT_NIK,
    PERMISSION.PENDUDUK_EXPORT_EXCEL,
    PERMISSION.SURAT_READ,
    PERMISSION.SURAT_CREATE,
    PERMISSION.SURAT_PUBLISH,
    PERMISSION.SURAT_DELETE,
    PERMISSION.USER_READ,
    PERMISSION.USER_CREATE,
    PERMISSION.USER_UPDATE,
  ],
  [PERAN_INTERNAL.SEKRETARIS]: [
    PERMISSION.PENDUDUK_READ,
    PERMISSION.PENDUDUK_CREATE,
    PERMISSION.PENDUDUK_UPDATE,
    PERMISSION.PENDUDUK_DECRYPT_NIK,
    PERMISSION.SURAT_READ,
    PERMISSION.SURAT_CREATE,
    PERMISSION.SURAT_PUBLISH,
    PERMISSION.USER_READ,
  ],
  [PERAN_INTERNAL.KAUR]: [
    PERMISSION.PENDUDUK_READ,
    PERMISSION.PENDUDUK_CREATE,
    PERMISSION.PENDUDUK_UPDATE,
    PERMISSION.SURAT_READ,
    PERMISSION.SURAT_CREATE,
    PERMISSION.SURAT_PUBLISH,
    PERMISSION.USER_READ,
  ],
  [PERAN_INTERNAL.KEPALA_JORONG]: [
    PERMISSION.PENDUDUK_READ,
    PERMISSION.PENDUDUK_CREATE,
    PERMISSION.SURAT_READ,
    PERMISSION.SURAT_CREATE,
    PERMISSION.USER_READ,
  ],
  [PERAN_INTERNAL.OPERATOR]: [
    PERMISSION.PENDUDUK_READ,
    PERMISSION.PENDUDUK_CREATE,
    PERMISSION.PENDUDUK_UPDATE,
    PERMISSION.SURAT_READ,
    PERMISSION.SURAT_CREATE,
    PERMISSION.USER_READ,
  ],

  // --- Agregat B2G (lintas tenant, TANPA PII dekripsi) ---
  [PERAN_AGREGAT.SUPER_ADMIN_NASIONAL]: Object.values(PERMISSION),
  [PERAN_AGREGAT.ADMIN_PROVINSI]: [
    PERMISSION.AGREGAT_READ,
    PERMISSION.PENDUDUK_READ,
    PERMISSION.USER_READ,
  ],
  [PERAN_AGREGAT.ADMIN_KABUPATEN_KOTA]: [
    PERMISSION.AGREGAT_READ,
    PERMISSION.PENDUDUK_READ,
    PERMISSION.USER_READ,
  ],
  [PERAN_AGREGAT.ADMIN_KECAMATAN]: [
    PERMISSION.AGREGAT_READ,
    PERMISSION.PENDUDUK_READ,
    PERMISSION.USER_READ,
  ],
};

// ---------------------------------------------------------------------------
// HELPER CEK IZIN
// ---------------------------------------------------------------------------
export function hasPermission(role: Peran | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  const perms = ROLE_PERMISSIONS[role];
  return perms ? perms.includes(permission) : false;
}

export function isInternalRole(role: Peran | null | undefined): role is PeranInternal {
  return !!role && Object.values(PERAN_INTERNAL).includes(role as PeranInternal);
}

export function isAgregatRole(role: Peran | null | undefined): role is PeranAgregat {
  return !!role && Object.values(PERAN_AGREGAT).includes(role as PeranAgregat);
}

/**
 * Peran agregat (B2G) dilarang dekripsi NIK (PII kependudukan).
 * Mereka hanya boleh melihat data agregat / statistik.
 *
 * PENGECUALIAN: SUPER_ADMIN_NASIONAL dalam mode lokal (development)
 * diizinkan dekripsi NIK untuk keperluan uji coba fitur UU PDP.
 * Produksi tetap dikunci oleh isLocalSuperadminMode().
 */
export function mayDecryptNik(role: Peran | null | undefined): boolean {
  if (role === PERAN_AGREGAT.SUPER_ADMIN_NASIONAL) {
    return isLocalSuperadminMode() && hasPermission(role, PERMISSION.PENDUDUK_DECRYPT_NIK);
  }
  return isInternalRole(role) && hasPermission(role, PERMISSION.PENDUDUK_DECRYPT_NIK);
}

/**
 * Peran agregat tidak boleh mengekspor Excel penduduk mentah.
 *
 * PENGECUALIAN: SUPER_ADMIN_NASIONAL dalam mode lokal (development)
 * diizinkan ekspor untuk keperluan uji coba.
 * Produksi tetap dikunci oleh isLocalSuperadminMode().
 */
export function mayExportPenduduk(role: Peran | null | undefined): boolean {
  if (role === PERAN_AGREGAT.SUPER_ADMIN_NASIONAL) {
    return isLocalSuperadminMode() && hasPermission(role, PERMISSION.PENDUDUK_EXPORT_EXCEL);
  }
  return isInternalRole(role) && hasPermission(role, PERMISSION.PENDUDUK_EXPORT_EXCEL);
}