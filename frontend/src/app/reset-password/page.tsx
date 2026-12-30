'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';

import { useI18n } from '@/components/auth/i18n-provider';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldError } from '@/components/ui/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiClient } from '@/services/api-client';

function ResetPasswordForm() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const [token, setToken] = useState(() => searchParams.get('token') ?? '');
  const [newPassword, setNewPassword] = useState('');
  const [errors, setErrors] = useState<{ token?: string; newPassword?: string }>({});
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next: { token?: string; newPassword?: string } = {};
    if (!token.trim()) next.token = t('required');
    if (!newPassword) next.newPassword = t('required');
    else if (newPassword.length < 8) next.newPassword = t('passwordTooShort');
    else if (newPassword.length > 128) next.newPassword = t('passwordTooLong');
    else if (!/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      next.newPassword = t('passwordWeak');
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    setError(null);
    setSubmitting(true);
    try {
      await apiClient.resetPassword(token.trim(), newPassword);
      setDone(true);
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
          <KeyRound className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{t('resetTitle')}</h1>
        <p className="text-sm text-muted-foreground">{t('resetSubtitle')}</p>
      </div>

      {done ? (
        <Alert variant="success" className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t('resetDone')}
        </Alert>
      ) : (
        <Card variant="elevated">
          <CardHeader>
            <CardTitle>{t('resetTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="token">{t('resetToken')}</Label>
                <Input
                  id="token"
                  value={token}
                  invalid={Boolean(errors.token)}
                  onChange={(e) => {
                    setToken(e.target.value);
                    setErrors((prev) => ({ ...prev, token: undefined }));
                  }}
                  onBlur={() => setErrors((prev) => ({ ...prev, token: token.trim() ? undefined : t('required') }))}
                  required
                />
                <FieldError>{errors.token}</FieldError>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="newPassword">{t('newPassword')}</Label>
                <Input
                  id="newPassword"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  invalid={Boolean(errors.newPassword)}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setErrors((prev) => ({ ...prev, newPassword: undefined }));
                  }}
                  onBlur={() => validate()}
                  required
                />
                <FieldError>{errors.newPassword}</FieldError>
              </div>
              {error && (
                <Alert variant="error" className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {error}
                </Alert>
              )}
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? t('saving') : t('updatePassword')}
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

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
