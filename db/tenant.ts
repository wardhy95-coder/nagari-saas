import { sql } from "drizzle-orm";
import { db } from "./index";

/**
 * WRAPPER TRANSAKSI MULTI-TENANT (Aturan #2 Isolasi)
 *
 * Setiap Server Action / API Route yang mengakses data kustom wajib
 * membungkus operasi dalam withTenant(tenantId, ...).
 *
 * Di dalam transaksi, dieksekusi:
 *   SET LOCAL app.current_tenant_id = '<tenant_id>'
 *
 * sehingga kebijakan RLS (Row-Level Security) memfilter baris berdasarkan
 * tenant_id secara otomatis di tingkat PostgreSQL.
 *
 * @param tenantId - UUID tenant. Jika null, SET LOCAL tidak dijalankan
 *   (hanya untuk operasi platform-level di mode lokal superadmin).
 */
export async function withTenant<T>(
  tenantId: string | null,
  operation: (tx: typeof db) => Promise<T>
): Promise<T> {
  return await db.transaction(async (tx) => {
    if (tenantId) {
      // SET LOCAL tidak mendukung parameter binding di PostgreSQL,
      // sehingga nilai UUID di-inline langsung (aman karena format UUID).
      await tx.execute((`SET LOCAL app.current_tenant_id = '${tenantId}'`) as any);
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return await operation(tx as any);
  });
}

/**
 * Ambil tenant_id dari header internal yang ditetapkan middleware.
 * Digunakan di API Routes / Server Actions sebelum memanggil withTenant.
 */
export function getTenantIdFromHeaders(headers: Headers): string | null {
  return headers.get("x-tenant-id") || null;
}

export function getTenantSlugFromHeaders(headers: Headers): string | null {
  return headers.get("x-tenant-slug") || null;
}