/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Mengizinkan subdomain dinamis untuk multi-tenant
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
        ],
      },
    ];
  },
  // Server Actions sudah stable default di Next.js 14, tidak perlu experimental.serverActions
};

module.exports = nextConfig;