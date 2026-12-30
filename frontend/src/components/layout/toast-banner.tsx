'use client';

import { useEffect } from 'react';
import { Sparkles, X } from 'lucide-react';

import { useI18n } from '@/components/auth/i18n-provider';
import { useToastStore } from '@/stores/toast-store';

/** Transient 3-second greeting banner shown after sign-in and sign-out. */
export function ToastBanner() {
  const { t } = useI18n();
  const toast = useToastStore((state) => state.toast);
  const dismiss = useToastStore((state) => state.dismiss);

  useEffect(() => {
    if (!toast) return;
    return () => dismiss();
  }, [toast, dismiss]);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4"
    >
      <div className="pointer-events-auto flex max-w-lg items-center gap-3 rounded-xl border border-primary/25 bg-card/95 px-4 py-3 text-sm font-medium text-foreground shadow-xl backdrop-blur-md animate-toast-in">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg brand-gradient text-primary-foreground">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="leading-snug">{toast.text}</span>
        <button
          type="button"
          aria-label={t('dismissToast')}
          onClick={dismiss}
          className="ml-2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-surface-soft hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
