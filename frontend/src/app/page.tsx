'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Film, KeyRound, ShieldCheck, Sparkles } from 'lucide-react';

import { useI18n } from '@/components/auth/i18n-provider';
import type { TranslationKey } from '@/config/i18n';
import { useSystemHealth } from '@/hooks/use-system-health';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const HEALTH_KEY = {
  idle: 'healthIdle',
  checking: 'healthChecking',
  up: 'healthUp',
  down: 'healthDown',
} as const;

export default function HomePage() {
  const { t } = useI18n();
  const health = useSystemHealth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    let isActive = true;
    const frame = requestAnimationFrame(() => {
      if (isActive) setMounted(true);
    });
    return () => {
      isActive = false;
      cancelAnimationFrame(frame);
    };
  }, []);

  const features: { icon: typeof KeyRound; title: TranslationKey; desc: TranslationKey; variant: 'default' | 'info' | 'teal' }[] = [
    { icon: KeyRound, title: 'featureAuth', desc: 'featureAuthDesc', variant: 'default' },
    { icon: ShieldCheck, title: 'featureRbac', desc: 'featureRbacDesc', variant: 'info' },
    { icon: Sparkles, title: 'featureByok', desc: 'featureByokDesc', variant: 'teal' },
  ];

  return (
    <div className="mx-auto h-full w-full max-w-6xl space-y-8 overflow-y-auto py-4">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-primary/20 bg-card p-8 shadow-sm sm:p-12">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-teal/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-4">
            <Badge variant="teal" className="gap-1.5 px-3 py-1">
              <Film className="h-3.5 w-3.5" aria-hidden="true" />
              {t('phaseBadge')}
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{t('heroTitle')}</h1>
            <p className="text-base leading-relaxed text-muted-foreground">{t('heroDescription')}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/register">
                <Button size="lg" className="gap-2">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  {t('heroCtaRegister')}
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" size="lg">
                  {t('heroCtaLogin')}
                </Button>
              </Link>
            </div>
          </div>
          <div className="brand-gradient hidden h-40 w-40 shrink-0 items-center justify-center rounded-2xl text-primary-foreground shadow-lg lg:flex">
            <Film className="h-20 w-20 opacity-90" aria-hidden="true" />
          </div>
        </div>
      </section>

      {/* Feature cards */}
      <section className="grid gap-4 md:grid-cols-3">
        {features.map(({ icon: Icon, title, desc, variant }) => (
          <Card key={title} variant="elevated" className="p-6">
            <Badge variant={variant} className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg p-0">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </Badge>
            <CardTitle className="mb-2">{t(title)}</CardTitle>
            <CardDescription>{t(desc)}</CardDescription>
          </Card>
        ))}
      </section>

      {/* Foundation status */}
      <Card variant="soft">
        <CardHeader>
          <CardTitle>{t('foundationTitle')}</CardTitle>
          <CardDescription>{t('foundationDescription')}</CardDescription>
        </CardHeader>
        <CardContent>
          {mounted && (
            <Alert
              variant={health.state === 'up' ? 'success' : health.state === 'down' ? 'error' : 'info'}
              className="flex items-center gap-2"
            >
              {health.state === 'up' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : health.state === 'down' ? (
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : null}
              {t(HEALTH_KEY[health.state])}
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
