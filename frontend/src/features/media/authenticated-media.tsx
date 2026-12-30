'use client';

import { useEffect, useState } from 'react';

import { useI18n } from '@/components/auth/i18n-provider';
import { Button } from '@/components/ui/button';
import { apiClient } from '@/services/api-client';

/** Authenticated image/audio renderer backed by a Blob URL (Bearer token is never sent by <img>/<audio>). */
export function AuthenticatedMedia({
  previewUrl,
  assetType,
  name,
  variant,
  onOpen,
}: {
  previewUrl: string;
  assetType: string;
  name: string;
  variant: 'thumb' | 'full';
  onOpen?: () => void;
}) {
  const { t } = useI18n();
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    apiClient.fetchAssetContent(previewUrl)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setMediaUrl(objectUrl);
        setError(false);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [previewUrl, attempt]);

  if (error) {
    return variant === 'thumb' ? (
      <Button type="button" size="sm" variant="ghost" className="h-8 px-2 text-xs text-destructive"
        onClick={() => setAttempt((value) => value + 1)}>
        {t('assetPreviewUnavailable')}
      </Button>
    ) : (
      <div className="space-y-2 rounded border border-border p-6 text-center text-sm text-destructive">
        <p>{t('assetPreviewUnavailable')}</p>
        <Button type="button" variant="outline" onClick={() => setAttempt((value) => value + 1)}>
          {t('assetPreviewLoading')}
        </Button>
      </div>
    );
  }

  if (!mediaUrl) {
    return variant === 'thumb' ? (
      <div className="flex h-10 w-10 items-center justify-center rounded border border-border bg-surface-soft text-xs text-muted-foreground">
        …
      </div>
    ) : (
      <div className="flex h-48 items-center justify-center rounded border border-border bg-surface-soft text-sm text-muted-foreground">
        {t('assetPreviewLoading')}
      </div>
    );
  }

  if (assetType === 'IMAGE') {
    return variant === 'thumb' ? (
      <button type="button" onClick={onOpen} className="inline-block rounded border border-border" aria-label={name}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl} alt={name} className="h-10 w-10 rounded object-cover" />
      </button>
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={mediaUrl} alt={name} className="max-h-72 w-full rounded border border-border object-contain" />
    );
  }

  return <audio controls preload="metadata" src={mediaUrl} className={variant === 'thumb' ? 'h-8 w-40' : 'w-full'} />;
}
