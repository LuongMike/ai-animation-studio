import { clientConfig } from '@/config/env';
import { ApiError, type SystemHealthResponse } from '@/types/api';

const SYSTEM_HEALTH_PATH = '/api/v1/system/health';

function apiUrl(path: string): string {
  const base = clientConfig.apiBaseUrl.replace(/\/$/, '');
  return `${base}${path}`;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...init,
    headers: {
      Accept: 'application/json',
      ...init?.headers,
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new ApiError(response.status, `Request to ${path} failed`);
  }

  return (await response.json()) as T;
}

export const apiClient = {
  getSystemHealth: () => request<SystemHealthResponse>(SYSTEM_HEALTH_PATH),
};
