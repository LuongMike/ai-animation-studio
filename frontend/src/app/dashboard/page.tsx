'use client';

import Link from 'next/link';
import { useI18n } from '@/components/auth/i18n-provider';
import { RequireAuth } from '@/components/auth/require-auth';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { visibleNavItems } from '@/config/navigation';
import { useAuthStore } from '@/stores/auth-store';

/**
 * Simple role-aware landing dashboard. Content will be expanded in later phases;
 * for now it greets the user and links directly to the sections they can access.
 */
export default function DashboardPage() {
  const { t } = useI18n();
  const user = useAuthStore((state) => state.user);
  const items = visibleNavItems(user?.permissions ?? []).filter((item) => item.href !== '/dashboard');
  const primaryRole = user?.roles[0] ?? 'USER';

  return (
    <RequireAuth>
      <div className="mx-auto h-full w-full max-w-none space-y-6 overflow-y-auto px-6 py-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              {t('dashboardWelcomeRole')}
            </p>
            <h1 className="text-2xl font-bold tracking-tight">
              {t('dashboardTitle').replace('{name}', user?.displayName ?? '')}
            </h1>
            <p className="text-sm text-muted-foreground">{t('dashboardSubtitle')}</p>
          </div>
          {user && (
            <Badge variant="teal" className="px-3 py-1">
              {t(`role_${primaryRole}` as 'role_USER')}
            </Badge>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card variant="default">
            <CardHeader>
              <CardTitle className="text-base">{t('dashboardAccountTitle')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">{t('dashboardAccountStatus')}</span>
                <Badge variant={user?.status === 'ACTIVE' ? 'success' : 'warning'}>
                  {user?.status === 'ACTIVE' ? t('statusActive') : t('statusSuspended')}
                </Badge>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">{t('dashboardAccountRole')}</span>
                <span className="font-medium">
                  {user?.roles.map((r) => t(`role_${r}` as 'role_USER')).join(', ')}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">{t('dashboardAccountPermissions')}</span>
                <span className="font-medium">{user?.permissions.length ?? 0}</span>
              </div>
            </CardContent>
          </Card>

          <Card variant="soft" className="sm:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">{t('dashboardQuickAccess')}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {items.length > 0 ? (
                items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link key={item.href} href={item.href}>
                      <Button variant="outline" size="sm" className="gap-2">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        {t(item.labelKey)}
                      </Button>
                    </Link>
                  );
                })
              ) : (
                <p className="text-sm text-muted-foreground">{t('dashboardNoShortcuts')}</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </RequireAuth>
  );
}
