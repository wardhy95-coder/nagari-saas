import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/index";
import { tenantDesa } from "@/db/schema";

/**
 * GET /api/tenant/resolve?slug=xxx
 * Middleware / client dapat memanggil endpoint ini untuk mendapatkan
 * tenant_id dari slug subdomain. Hanya digunakan untuk bootstrap cache
 * atau verifikasi; otorisasi sebenarnya dilakukan oleh withTenant().
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");

  if (!slug) {
    return NextResponse.json({ error: "Slug wajib diisi" }, { status: 400 });
  }

  const tenant = await db
    .select({ id: tenantDesa.id, nama: tenantDesa.nama, statusAktif: tenantDesa.statusAktif })
    .from(tenantDesa)
    .where(eq(tenantDesa.slugSubdomain, slug))
    .limit(1);

  if (tenant.length === 0 || !tenant[0].statusAktif) {
    return NextResponse.json({ error: "Tenant tidak ditemukan atau tidak aktif" }, { status: 404 });
  }

  return NextResponse.json({ tenantId: tenant[0].id, nama: tenant[0].nama });
}