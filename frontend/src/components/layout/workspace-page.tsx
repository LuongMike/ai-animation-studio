'use client';

import { useI18n } from '@/components/auth/i18n-provider';
import { RequireAuth } from '@/components/auth/require-auth';
import { Card, CardContent } from '@/components/ui/card';
import type { TranslationKey } from '@/config/i18n';
import { useAuthStore } from '@/stores/auth-store';

interface WorkspacePageProps {
  /** Permission gate; omit for any signed-in user. */
  permission?: string;
  titleKey: TranslationKey;
  descriptionKey?: TranslationKey;
}

/** Snapshot helper for conditional actions outside React hooks. */
export function hasPermission(permission: string): boolean {
  return useAuthStore.getState().user?.permissions.includes(permission) ?? false;
}

/** Clean empty placeholder for sections that are intentionally not implemented yet. */
export function WorkspacePage({ permission, titleKey, descriptionKey }: WorkspacePageProps) {
  const { t } = useI18n();

  return (
    <RequireAuth permission={permission}>
      <div className="mx-auto h-full w-full max-w-none space-y-5 overflow-y-auto px-6 py-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight">{t(titleKey)}</h1>
          {descriptionKey && <p className="text-sm text-muted-foreground">{t(descriptionKey)}</p>}
        </div>
        <Card variant="soft">
          <CardContent className="pt-5 text-sm text-muted-foreground">{t('modulePlaceholder')}</CardContent>
        </Card>
      </div>
    </RequireAuth>
  );
}
