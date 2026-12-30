'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Globe, Moon, Sparkles, Sun, Users } from 'lucide-react';

import { useI18n } from '@/components/auth/i18n-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Language } from '@/stores/preferences-store';
import { apiClient } from '@/services/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { useToastStore } from '@/stores/toast-store';

const LANGUAGES: { code: Language; label: string }[] = [
  { code: 'vi', label: 'Tiếng Việt' },
  { code: 'en', label: 'English' },
  { code: 'ja', label: '日本語' },
];

export function AppHeader() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const clear = useAuthStore((state) => state.clear);
  const showToast = useToastStore((state) => state.show);
  const { t, language, setLanguage, theme, toggleTheme } = useI18n();
  const [languageOpen, setLanguageOpen] = useState(false);

  // Hydrate session on reload using the HttpOnly refresh cookie.
  useEffect(() => {
    if (!useAuthStore.getState().accessToken) {
      void apiClient.getProfile().catch(() => undefined);
    }
  }, []);

  const handleLogout = async () => {
    await apiClient.logout().catch(() => undefined);
    clear();
    showToast(t('goodbye'), 'goodbye');
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-card/90 backdrop-blur-md">
      <div className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="brand-gradient flex h-9 w-9 items-center justify-center rounded-lg text-primary-foreground shadow-sm">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-base font-semibold tracking-tight text-foreground">{t('appName')}</span>
            <span className="text-[10px] font-medium uppercase tracking-wider text-brand-teal">
              {t('phaseBadge')}
            </span>
          </span>
        </Link>

        <nav className="flex shrink-0 items-center gap-2 text-sm">
          {user && user.permissions.includes('admin:users:read') && (
            <Link href="/admin/users">
              <Button variant="ghost" size="sm" className="gap-1.5">
                <Users className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{t('users')}</span>
              </Button>
            </Link>
          )}

          <div className="relative">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label={t('selectLanguage')}
              aria-expanded={languageOpen}
              onClick={() => setLanguageOpen((open) => !open)}
              className="gap-1.5"
            >
              <Globe className="h-4 w-4 text-primary" aria-hidden="true" />
              <span className="hidden sm:inline">{LANGUAGES.find((item) => item.code === language)?.label}</span>
              <span className="sm:hidden">{language.toUpperCase()}</span>
            </Button>
            {languageOpen && (
              <div className="absolute right-0 top-full mt-2 w-40 rounded-lg border border-border bg-card p-1 shadow-lg">
                {LANGUAGES.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      setLanguage(item.code);
                      setLanguageOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors ${
                      item.code === language
                        ? 'bg-primary/10 font-medium text-primary'
                        : 'text-foreground hover:bg-surface-soft'
                    }`}
                  >
                    {item.label}
                    {item.code === language && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={t('toggleTheme')}
            title={theme === 'dark' ? t('lightMode') : t('darkMode')}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          {user ? (
            <>
              <Link href="/profile">
                <Badge variant="teal" className="cursor-pointer px-3 py-1.5 text-xs">
                  {user.displayName}
                </Badge>
              </Link>
              <Button type="button" variant="ghost" size="sm" onClick={handleLogout}>
                {t('signOut')}
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">{t('signIn')}</Button>
              </Link>
              <Link href="/register">
                <Button size="sm">{t('register')}</Button>
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
