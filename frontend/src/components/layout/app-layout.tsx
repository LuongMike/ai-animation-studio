'use client';

import { useEffect, type ReactNode } from 'react';

import { I18nProvider } from '@/components/auth/i18n-provider';
import { AppHeader } from '@/components/layout/app-header';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { ToastBanner } from '@/components/layout/toast-banner';
import { hydratePreferences } from '@/stores/preferences-store';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  useEffect(() => {
    const frame = requestAnimationFrame(() => hydratePreferences());
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <I18nProvider>
      <ToastBanner />
      <div className="flex h-screen flex-col overflow-hidden bg-gradient-to-b from-surface-soft/70 via-background to-background">
        <AppHeader />
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <AppSidebar />
          <main className="min-h-0 min-w-0 flex-1 overflow-hidden">{children}</main>
        </div>
      </div>
    </I18nProvider>
  );
}
