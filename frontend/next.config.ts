import type { NextConfig } from 'next';

/** Browser /api/* and /actuator/* requests are proxied to BACKEND_INTERNAL_URL (server-side only). */
const backendInternalUrl = (
  process.env.BACKEND_INTERNAL_URL ?? 'http://localhost:8080'
).replace(/\/$/, '');

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${backendInternalUrl}/api/:path*`,
      },
      {
        source: '/actuator/:path*',
        destination: `${backendInternalUrl}/actuator/:path*`,
      },
    ];
  },
};

export default nextConfig;
