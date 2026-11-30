import { Redis } from "@upstash/redis";

/**
 * Cache slug -> tenant_id yang dibaca middleware (kunci: tenant:slug:<slug>).
 * Mengembalikan false bila Redis tidak tersedia; pemanggil menampilkan peringatan.
 */
function client() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

export async function setTenantCache(slug: string, id: string): Promise<boolean> {
  try {
    const r = client();
    if (!r) return false;
    await r.set(`tenant:slug:${slug}`, JSON.stringify({ id }));
    return true;
  } catch {
    return false;
  }
}

export async function delTenantCache(slug: string): Promise<boolean> {
  try {
    const r = client();
    if (!r) return false;
    await r.del(`tenant:slug:${slug}`);
    return true;
  } catch {
    return false;
  }
}
