/**
 * Resolves the internal backend origin for Next.js server-side rewrites.
 * Reads the root .env as a fallback so `npm run dev` works without exporting
 * BACKEND_INTERNAL_URL manually. Process environment always takes precedence.
 */
import fs from 'node:fs';
import path from 'node:path';

import type { NextConfig } from 'next';

function readRootEnv(key: string): string | undefined {
  let dir = process.cwd();
  for (;;) {
    const candidate = path.join(dir, '.env');
    if (fs.existsSync(candidate)) {
      const lines = fs.readFileSync(candidate, 'utf8').split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eq = trimmed.indexOf('=');
        if (eq <= 0) continue;
        if (trimmed.slice(0, eq).trim() === key) {
          return trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
        }
      }
      return undefined;
    }
    const parent = path.dirname(dir);
    if (parent === dir) return undefined;
    dir = parent;
  }
}

/**
 * Default to this project's local backend port (8081) so an unrelated service on
 * port 8080 (e.g. another Docker stack) can never intercept /api or /actuator.
 * BACKEND_INTERNAL_URL / root .env may still override it for Docker deployments.
 */
const backendInternalUrl = (
  process.env.BACKEND_INTERNAL_URL ||
  readRootEnv('BACKEND_INTERNAL_URL') ||
  'http://localhost:8081'
).replace(/\/$/, '');

const nextConfig: NextConfig = {
  async rewrites() {
    console.log(`[studio-proxy] /api and /actuator -> ${backendInternalUrl}`);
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
