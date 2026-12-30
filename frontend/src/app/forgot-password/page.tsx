'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Mail } from 'lucide-react';

import { useI18n } from '@/components/auth/i18n-provider';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldError } from '@/components/ui/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EMAIL_REGEX } from '@/lib/login-validation';
import { apiClient } from '@/services/api-client';

type DevToken = { resetToken: string; expiresInSeconds: number };

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [devToken, setDevToken] = useState<DevToken | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim()) {
      setEmailError(t('required'));
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setEmailError(t('emailInvalid'));
      return;
    }
    setEmailError(null);
    setError(null);
    setSubmitting(true);
    try {
      const response = await apiClient.forgotPassword(email.trim().toLowerCase());
      setSent(true);
      if (response && typeof response === 'object' && 'resetToken' in response) {
        setDevToken({
          resetToken: response.resetToken,
          expiresInSeconds: response.expiresInSeconds,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-md flex-col items-center justify-center overflow-y-auto px-2 py-4">
      <div className="space-y-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl brand-gradient text-primary-foreground shadow-md">
          <Mail className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{t('forgotTitle')}</h1>
        <p className="text-sm text-muted-foreground">{t('forgotSubtitle')}</p>
      </div>

      {sent ? (
        <div className="w-full space-y-3">
          <Alert variant="success" className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t('resetSent')}
          </Alert>
          {devToken ? (
            <Card variant="elevated">
              <CardHeader>
                <CardTitle>{t('devResetTitle')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  {t('devResetHint').replace('{minutes}', String(Math.round(devToken.expiresInSeconds / 60)))}
                </p>
                <code className="block break-all rounded-md border border-border bg-surface-soft p-2 text-xs">
                  {devToken.resetToken}
                </code>
                <Link
                  href={`/reset-password?token=${encodeURIComponent(devToken.resetToken)}`}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                >
                  {t('devResetContinue')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </CardContent>
            </Card>
          ) : null}
          <p className="text-center text-sm">
            <Link href="/login" className="font-medium text-primary hover:underline">
              {t('backToLogin')}
            </Link>
          </p>
        </div>
      ) : (
        <Card variant="elevated">
          <CardHeader>
            <CardTitle>{t('forgotTitle')}</CardTitle>
            <CardDescription>{t('forgotSubtitle')}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">{t('email')}</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder={t('emailPlaceholder')}
                  value={email}
                  invalid={Boolean(emailError)}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailError(null);
                  }}
                  onBlur={() =>
                    setEmailError(
                      !email.trim() ? t('required') : EMAIL_REGEX.test(email.trim()) ? null : t('emailInvalid'),
                    )
                  }
                  required
                />
                <FieldError>{emailError}</FieldError>
              </div>
              {error && (
                <Alert variant="error" className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {error}
                </Alert>
              )}
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? t('loading') : t('requestResetToken')}
              </Button>
              <p className="text-center text-sm">
                <Link href="/login" className="font-medium text-primary hover:underline">
                  {t('backToLogin')}
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
