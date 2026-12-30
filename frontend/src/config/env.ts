/**
 * Browser-safe runtime configuration.
 * Only NEXT_PUBLIC_* values (never secrets) may be read here.
 */
export const clientConfig = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? '',
  appName: 'AI Animation Studio',
} as const;
