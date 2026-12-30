'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AlertCircle, LockKeyhole, Sparkles } from 'lucide-react';

import { useI18n } from '@/components/auth/i18n-provider';
import { LoginShowcase } from '@/components/layout/login-showcase';
import { resolveErrorMessage } from '@/config/error-messages';
import { welcomeBackMessage } from '@/config/i18n';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldError } from '@/components/ui/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EMAIL_REGEX } from '@/lib/login-validation';
import { apiClient } from '@/services/api-client';
import { ApiError } from '@/types/api';
import { useAuthStore } from '@/stores/auth-store';
import { useToastStore } from '@/stores/toast-store';

export default function LoginPage() {
  const router = useRouter();
  const { t, language } = useI18n();
  const setSession = useAuthStore((state) => state.setSession);
  const showToast = useToastStore((state) => state.show);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next: { email?: string; password?: string } = {};
    if (!email.trim()) next.email = t('required');
    else if (!EMAIL_REGEX.test(email.trim())) next.email = t('emailInvalid');
    if (!password) next.password = t('required');
    else if (password.length < 8) next.password = t('passwordTooShort');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const session = await apiClient.login({ email: email.trim().toLowerCase(), password });
      setSession(session);
      showToast(welcomeBackMessage(language, session.user.displayName), 'welcome');
      router.push('/dashboard');
    } catch (error) {
      const fallback = error instanceof ApiError ? 'loginFailed' : 'networkError';
      setServerError(
        resolveErrorMessage(
          language,
          error instanceof ApiError ? error.code : 'NETWORK_ERROR',
          error instanceof ApiError ? error.status : undefined,
          !(error instanceof ApiError),
          fallback,
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex h-full w-full overflow-hidden">
      <LoginShowcase />

      <div className="flex h-full w-full flex-col items-center justify-center overflow-y-auto px-6 py-8 lg:w-1/2">
        <div className="w-full max-w-md space-y-5">
          <div className="space-y-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl brand-gradient text-primary-foreground shadow-md lg:hidden">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">{t('loginTitle')}</h1>
            <p className="text-sm text-muted-foreground">{t('loginSubtitle')}</p>
          </div>

          {serverError && (
            <Alert variant="error" className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {serverError}
            </Alert>
          )}

          <Card variant="elevated">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <LockKeyhole className="h-5 w-5 text-primary" aria-hidden="true" />
                {t('signIn')}
              </CardTitle>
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
                    invalid={Boolean(errors.email)}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    onBlur={() =>
                      setErrors((prev) => ({
                        ...prev,
                        email: !email.trim()
                          ? t('required')
                          : EMAIL_REGEX.test(email.trim())
                            ? undefined
                            : t('emailInvalid'),
                      }))
                    }
                    required
                  />
                  <FieldError>{errors.email}</FieldError>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">{t('password')}</Label>
                    <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">
                      {t('forgotPassword')}
                    </Link>
                  </div>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    invalid={Boolean(errors.password)}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setErrors((prev) => ({ ...prev, password: undefined }));
                    }}
                    onBlur={() =>
                      setErrors((prev) => ({
                        ...prev,
                        password: !password
                          ? t('required')
                          : password.length < 8
                            ? t('passwordTooShort')
                            : undefined,
                      }))
                    }
                    required
                  />
                  <FieldError>{errors.password}</FieldError>
                </div>
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? t('loading') : t('loginSubmit')}
                </Button>
                <p className="text-center text-sm text-muted-foreground">
                  <Link href="/register" className="font-medium text-primary hover:underline">
                    {t('createAccountLink')}
                  </Link>
                </p>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
