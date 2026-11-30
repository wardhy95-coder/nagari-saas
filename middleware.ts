import { NextResponse, type NextRequest } from 'next/server';
import { Redis } from '@upstash/redis';

/**
 * MIDDLEWARE ROUTING SUBDOMAIN MULTI-TENANT
 *
 * Alur:
 * 1. Baca Host Header (misal: nagari-sungaipua.desa.id atau sungaipua.localhost:3000)
 * 2. Ekstrak slug subdomain.
 * 3. Cek ke Redis (cache tenant slug -> tenant_id).
 * 4. Suntikkan header internal x-tenant-id dan x-tenant-slug.
 * 5. Server Actions / API Routes selanjutnya menggunakan header x-tenant-id
 *    untuk SET LOCAL app.current_tenant_id melalui withTenant().
 */

const TENANT_DOMAIN_SUFFIX = process.env.TENANT_DOMAIN_SUFFIX || 'desa.id';
const LOCALHOST_REGEX = /^([a-z0-9-]+)\.localhost(?::\d+)?$/;

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export const runtime = 'experimental-edge';

const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const IS_DEV = process.env.NODE_ENV !== 'production';

export async function middleware(request: NextRequest) {
  const host = request.headers.get('host') || '';
  const pathname = request.nextUrl.pathname;

  // Khusus development (mis. Codespaces, tanpa subdomain): ?nagari=<slug> disimpan di cookie.
  const slugParam = request.nextUrl.searchParams.get('nagari');
  const devSlug =
    IS_DEV && slugParam && slugParam.length <= 60 && SLUG_REGEX.test(slugParam) ? slugParam : null;
  const withDevCookie = (res: NextResponse) => {
    if (devSlug) {
      res.cookies.set('dev_tenant', devSlug, { path: '/', httpOnly: true, sameSite: 'lax' });
    }
    return res;
  };

  // --- Bypass untuk rute yang tidak perlu konteks tenant ---
  if (
    pathname === '/' ||
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/api/tenant') ||
    pathname.startsWith('/superadmin') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/_next') ||
    pathname === '/favicon.ico' ||
    pathname === '/robots.txt'
  ) {
    return withDevCookie(NextResponse.next());
  }

  // --- 1. Ekstrak slug subdomain dari Host ---
  let slug: string | null = null;

  // Pola development: subdomain.localhost:3000
  const localhostMatch = host.match(LOCALHOST_REGEX);
  if (localhostMatch) {
    slug = localhostMatch[1];
  }
  // Pola produksi: subdomain.desa.id
  else if (host.endsWith(`.${TENANT_DOMAIN_SUFFIX}`)) {
    slug = host.slice(0, -(TENANT_DOMAIN_SUFFIX.length + 1)).split('.')[0];
  }
  // Khusus development (mis. Codespaces): ?nagari=, cookie dev_tenant, lalu env DEV_TENANT_SLUG.
  if (!slug && IS_DEV) {
    const cookieSlug = request.cookies.get('dev_tenant')?.value;
    slug =
      devSlug ||
      (cookieSlug && SLUG_REGEX.test(cookieSlug) ? cookieSlug : null) ||
      process.env.DEV_TENANT_SLUG ||
      null;
  }
  // Tidak ada subdomain terdeteksi → arahkan ke halaman pemilihan tenant / landing page
  if (!slug) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // --- 2. Cek cache tenant di Redis (slug -> tenant_id) ---
  let tenantId: string | null = null;
  try {
    const cached = await redis.get(`tenant:slug:${slug}`);
    if (cached) {
      const parsed = typeof cached === 'string' ? JSON.parse(cached) : (cached as { id: string });
      tenantId = parsed.id as string;
    }
  } catch {
    // Redis tidak tersedia: biarkan tenantId kosong.
    // Server Action akan menolak karena RLS tidak terpenuhi (tenant_id null).
  }

  // Cache kosong/Redis mati: tanya database lewat endpoint resolve (hanya mengembalikan nagari aktif).
  if (!tenantId) {
    try {
      const res = await fetch(
        new URL(`/api/tenant/resolve?slug=${encodeURIComponent(slug)}`, request.url)
      );
      if (res.ok) {
        const body = (await res.json()) as { tenantId?: string };
        if (body.tenantId) {
          tenantId = body.tenantId;
          redis.set(`tenant:slug:${slug}`, JSON.stringify({ id: tenantId })).catch(() => {});
        }
      }
    } catch {
      // abaikan: tenantId tetap kosong
    }
  }

  // --- 3. Suntikkan header internal ---
  const headers = new Headers(request.headers);
  headers.set('x-tenant-slug', slug);
  if (tenantId) {
    headers.set('x-tenant-id', tenantId);
  }

  return withDevCookie(
    NextResponse.next({
      request: {
        headers,
      },
    })
  );
}

export const config = {
  matcher: [
    /*
     * Cocokkan semua path kecuali:
     * - /api/auth  : Better Auth routes (global)
     * - /api/tenant: internal tenant resolution
     * - /_next/*   : static assets Next.js
     * - favicon.ico / robots.txt
     */
    '/((?!api/auth|api/tenant|_next/static|_next/image|favicon.ico|robots.txt).*)',
  ],
};