'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';

import { useI18n } from '@/components/auth/i18n-provider';
import { Alert } from '@/components/ui/alert';
import { apiClient } from '@/services/api-client';
import { useAuthStore } from '@/stores/auth-store';

interface RequireAuthProps {
  children: ReactNode;
  permission?: string;
}

export function RequireAuth({ children, permission }: RequireAuthProps) {
  const router = useRouter();
  const { t } = useI18n();
  const accessToken = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        if (!useAuthStore.getState().accessToken) {
          await apiClient.getProfile();
        }
        const state = useAuthStore.getState();
        if (!state.accessToken) {
          if (!cancelled) router.replace('/login');
          return;
        }
        if (permission && !state.user?.permissions.includes(permission)) {
          if (!cancelled) router.replace('/dashboard');
        }
      } catch {
        if (!cancelled) router.replace('/login');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [permission, router]);

  if (loading || !accessToken || !user) {
    return <p className="text-sm text-muted-foreground">{t('loading')}</p>;
  }
  if (permission && !user.permissions.includes(permission)) {
    return <Alert variant="error">{t('noPermission')}</Alert>;
  }
  return <>{children}</>;
}
