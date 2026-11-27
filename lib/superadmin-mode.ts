/**
 * SUPERADMIN MODE GUARD (Lokal / Development Only)
 *
 * Memastikan akses superadmin penuh / lintas-modul hanya aktif di lingkungan
 * lokal. Secara default NONAKTIF di production (NODE_ENV === 'production').
 *
 * Aktivasi di production HANYA jika ENABLE_LOCAL_SUPERADMIN=true diatur
 * secara eksplisit (disarankan hanya untuk staging/darurat).
 */

import { headers } from "next/headers";

/**
 * Variabel lingkungan yang mengontrol mode superadmin lokal.
 */
const IS_PRODUCTION = process.env.NODE_ENV === "production";
const EXPLICIT_LOCAL_FLAG =
  process.env.ENABLE_LOCAL_SUPERADMIN === "true";

/**
 * Daftar host yang dianggap "lokal" untuk development.
 */
const LOCAL_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
]);

/**
 * Periksa apakah host request adalah host lokal (localhost / 127.0.0.1 / *.localhost).
 */
function isLocalHost(host: string): boolean {
  // Hilangkan port jika ada (contoh: localhost:3000 -> localhost)
  const hostname = host.split(":")[0];

  if (LOCAL_HOSTS.has(hostname)) return true;
  if (hostname.endsWith(".localhost")) return true;
  return false;
}

/**
 * Tentukan apakah mode superadmin lokal diizinkan.
 *
 * Aturan:
 * 1. Jika NODE_ENV === 'production' DAN ENABLE_LOCAL_SUPERADMIN !== 'true' → FALSE (dikunci).
 * 2. Jika NODE_ENV !== 'production' (development/test) → TRUE (asumsi lokal).
 * 3. Jika NODE_ENV === 'production' DAN ENABLE_LOCAL_SUPERADMIN === 'true' → TRUE (override eksplisit).
 *
 * Jika `request` disediakan, host juga akan diperiksa agar cocok dengan pola lokal.
 */
export function isLocalSuperadminMode(request?: {
  headers?: Headers;
}): boolean {
  // Guard produksi yang ketat
  if (IS_PRODUCTION && !EXPLICIT_LOCAL_FLAG) {
    return false;
  }

  // Jika bukan production, mode lokal diizinkan asalkan tidak ada override produksi yang mencabut
  if (!IS_PRODUCTION) {
    return true;
  }

  // Production dengan flag eksplisit → periksa host (opsional, tetap aman)
  if (request?.headers) {
    const host = request.headers.get("host") || "";
    return isLocalHost(host) || EXPLICIT_LOCAL_FLAG;
  }

  return EXPLICIT_LOCAL_FLAG;
}

/**
 * Konfigurasi superadmin lokal untuk kebutuhan logging dan debugging.
 * Tidak menyimpan kredensial atau PII.
 */
export function getLocalSuperadminConfig() {
  return {
    enabled: isLocalSuperadminMode(),
    production: IS_PRODUCTION,
    explicitFlag: EXPLICIT_LOCAL_FLAG,
  } as const;
}

/**
 * Lempar error jika mode superadmin lokal tidak diizinkan (misal dipanggil di production tanpa flag).
 * Digunakan sebagai guard tambahan di Server Action / API Route.
 */
export function requireLocalSuperadminMode(): void {
  if (!isLocalSuperadminMode()) {
    throw new Error(
      "FORBIDDEN: Mode superadmin lokal nonaktif di lingkungan ini. " +
        "Aktifkan hanya di development atau set ENABLE_LOCAL_SUPERADMIN=true di production."
    );
  }
}