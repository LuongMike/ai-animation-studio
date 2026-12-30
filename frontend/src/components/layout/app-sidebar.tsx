'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Menu, X } from 'lucide-react';
import { useState } from 'react';

import { useI18n } from '@/components/auth/i18n-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { visibleNavItems } from '@/config/navigation';
import { useAuthStore } from '@/stores/auth-store';

/** Left sidebar showing only the sections the signed-in role actually has permissions for. */
export function AppSidebar() {
  const pathname = usePathname();
  const { t } = useI18n();
  const user = useAuthStore((state) => state.user);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const items = visibleNavItems(user.permissions);
  const groups = [
    { key: 'workspace', label: t('sidebarWorkspace') },
    { key: 'platform', label: t('sidebarPlatform') },
  ] as const;

  const content = (
    <>
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {t('sidebarTitle')}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {user.roles.map((role) => (
              <Badge key={role} variant="teal" className="px-2 py-0.5 text-[10px]">
                {role}
              </Badge>
            ))}
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label={t('dismissToast')}
          onClick={() => setMobileOpen(false)}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groups.map((group) => {
          const groupItems = items.filter((item) => item.group === group.key);
          if (groupItems.length === 0) return null;
          return (
            <div key={group.key} className="space-y-1">
              <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group.label}
              </p>
              {groupItems.map(({ href, icon: Icon, labelKey }) => {
                const active = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                      active
                        ? 'bg-primary/10 font-medium text-primary'
                        : 'text-foreground/80 hover:bg-surface-soft hover:text-foreground'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="flex-1 truncate">{t(labelKey)}</span>
                    {active && <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
        {t('sidebarPermissionsLabel')}: {user.permissions.length}
      </div>
    </>
  );

  return (
    <>
      <div className="flex items-center justify-between border-b border-border bg-card/70 px-4 py-2 md:hidden">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t('sidebarTitle')}
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5"
          aria-label={t('sidebarTitle')}
          onClick={() => setMobileOpen((open) => !open)}
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          {t('sidebarTitle')}
        </Button>
      </div>
      <aside className="hidden h-full w-64 shrink-0 flex-col border-r border-border bg-card/70 md:flex">
        {content}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="flex h-full w-64 flex-col border-r border-border bg-background shadow-xl">
            {content}
          </div>
          <button
            type="button"
            className="flex-1 bg-black/40"
            aria-label={t('dismissToast')}
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}
    </>
  );
}
