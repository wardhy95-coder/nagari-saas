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
  experimental: {
    // Optional: enable server actions if not already stable in Next 14
    serverActions: true,
  },
};

module.exports = nextConfig;