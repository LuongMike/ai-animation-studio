import { useEffect, useState } from 'react';

import { apiClient } from '@/services/api-client';

interface HealthStatus {
  state: 'idle' | 'checking' | 'up' | 'down';
}

/**
 * Foundation hook demonstrating the API service layer.
 * No business features are wired to it yet.
 */
export function useSystemHealth(): HealthStatus {
  const [status, setStatus] = useState<HealthStatus>({ state: 'checking' });

  useEffect(() => {
    let active = true;
    apiClient
      .getSystemHealth()
      .then(() => {
        if (active) setStatus({ state: 'up' });
      })
      .catch(() => {
        if (active) setStatus({ state: 'down' });
      });
    return () => {
      active = false;
    };
  }, []);

  return status;
}
