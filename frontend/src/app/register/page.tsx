'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BriefcaseBusiness,
  CheckCircle2,
  Clapperboard,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

import { useI18n } from '@/components/auth/i18n-provider';
import { resolveErrorMessage } from '@/config/error-messages';
import { welcomeBackMessage } from '@/config/i18n';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FieldError } from '@/components/ui/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  INITIAL_REGISTER_VALUES,
  fieldsForAccountType,
  hasErrors,
  validateField,
  validateRegisterForm,
  type AccountType,
  type FieldErrors,
  type RegisterField,
  type RegisterFormValues,
} from '@/lib/register-validation';
import { apiClient } from '@/services/api-client';
import { ApiError } from '@/types/api';
import { useAuthStore } from '@/stores/auth-store';
import { useToastStore } from '@/stores/toast-store';

type Step = 'type' | 'form';

export default function RegisterPage() {
  const router = useRouter();
  const { t, language, setLanguage } = useI18n();
  const setSession = useAuthStore((state) => state.setSession);
  const showToast = useToastStore((state) => state.show);
  const [step, setStep] = useState<Step>('type');
  const [values, setValues] = useState<RegisterFormValues>({
    ...INITIAL_REGISTER_VALUES,
    preferredLocale: language,
  });
  const [touched, setTouched] = useState<Partial<Record<RegisterField, boolean>>>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const isProvider = values.accountType === 'PROVIDER';
  const providerOnly: RegisterField[] = [
    'studioName', 'taxCode', 'websiteUrl', 'portfolioUrl', 'serviceCategories', 'providerAgreement',
  ];

  const chooseType = (type: AccountType) => {
    setValues((prev) => ({ ...prev, accountType: type }));
    setErrors({});
    setTouched({});
    setServerError(null);
    setStep('form');
  };

  const updateField = <K extends RegisterField>(field: K, value: RegisterFormValues[K]) => {
    const next = { ...values, [field]: value };
    setValues(next);
    if (touched[field] || errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: validateField(field, next) }));
    }
    if (field === 'password' && touched.confirmPassword) {
      setErrors((prev) => ({ ...prev, confirmPassword: validateField('confirmPassword', next) }));
    }
    setServerError(null);
  };

  const handleBlur = (field: RegisterField) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: validateField(field, values) }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateRegisterForm(values);
    setErrors(nextErrors);
    const allTouched: Partial<Record<RegisterField, boolean>> = {};
    for (const field of fieldsForAccountType(values.accountType)) allTouched[field] = true;
    setTouched(allTouched);
    if (hasErrors(nextErrors)) return;

    setSubmitting(true);
    setServerError(null);
    try {
      await apiClient.register({
        displayName: values.displayName.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        phone: values.phone.trim() || null,
        jobTitle: values.jobTitle.trim(),
        organization: values.organization.trim() || null,
        bio: values.bio.trim() || null,
        locale: values.preferredLocale,
        accountType: values.accountType,
        ...(isProvider
          ? {
              studioName: values.studioName.trim(),
              taxCode: values.taxCode.trim() || null,
              websiteUrl: values.websiteUrl.trim() || null,
              portfolioUrl: values.portfolioUrl.trim(),
              serviceCategories: values.serviceCategories.trim(),
              providerAgreement: true,
            }
          : {}),
      });
      setSuccess(true);
      const session = await apiClient.login({ email: values.email.trim().toLowerCase(), password: values.password });
      setSession(session);
      showToast(welcomeBackMessage(language, session.user.displayName), 'welcome');
      router.push('/profile');
    } catch (error) {
      const apiError = error instanceof ApiError ? error : undefined;
      setServerError(
        resolveErrorMessage(
          language,
          apiError?.code ?? (error instanceof Error ? error.message : undefined),
          apiError?.status,
          apiError?.isNetworkError ?? !(error instanceof ApiError),
          'registerFailed',
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const fieldProps = (field: RegisterField) => ({
    id: field,
    name: field,
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
    invalid: Boolean(errors[field]),
    onBlur: () => handleBlur(field),
  });

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-4 py-4">
      <div className="w-full max-w-4xl space-y-3">
        {/* Compact header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            {step === 'form' && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t('backToAccountType')}
                onClick={() => {
                  setStep('type');
                  setServerError(null);
                }}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{t('registerTitle')}</h1>
              <p className="text-xs text-muted-foreground">{t('registerSubtitle')}</p>
            </div>
          </div>
          <Badge variant={isProvider ? 'teal' : 'default'} className="px-3 py-1">
            {isProvider ? t('accountTypeProviderBadge') : t('accountTypeUserBadge')}
          </Badge>
        </div>

        {success && (
          <Alert variant="success" className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t('registerSuccess')}
          </Alert>
        )}
        {serverError && (
          <Alert variant="error" className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {serverError}
          </Alert>
        )}

        {step === 'type' ? (
          /* Step 1: explicit account-type choice */
          <div className="grid gap-4 md:grid-cols-2">
            <Card
              variant="elevated"
              className="cursor-pointer p-6 transition-all hover:border-primary hover:shadow-lg"
              onClick={() => chooseType('USER')}
            >
              <CardContent className="space-y-3 p-0">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl brand-gradient text-primary-foreground shadow-sm">
                  <Clapperboard className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="text-xl font-semibold">{t('userAccount')}</h2>
                <p className="text-sm text-muted-foreground">{t('userAccountDesc')}</p>
                <Button type="button" className="mt-2 w-full" onClick={() => chooseType('USER')}>
                  {t('continueWithType')}
                </Button>
              </CardContent>
            </Card>

            <Card
              variant="highlight"
              className="cursor-pointer p-6 transition-all hover:border-brand-teal hover:shadow-lg"
              onClick={() => chooseType('PROVIDER')}
            >
              <CardContent className="space-y-3 p-0">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-teal/25 text-foreground">
                  <BriefcaseBusiness className="h-6 w-6 text-brand-teal" aria-hidden="true" />
                </div>
                <h2 className="text-xl font-semibold">{t('providerAccount')}</h2>
                <p className="text-sm text-muted-foreground">{t('providerAccountDesc')}</p>
                <Button type="button" variant="teal" className="mt-2 w-full" onClick={() => chooseType('PROVIDER')}>
                  {t('continueWithType')}
                </Button>
              </CardContent>
            </Card>
            <p className="text-center text-xs text-muted-foreground md:col-span-2">
              {t('accountTypeSubtitle')}
            </p>
          </div>
        ) : (
          /* Step 2: dedicated form; provider fields only exist in PROVIDER flow */
          <Card variant="default" className="overflow-hidden">
            <div className="flex items-center gap-2 border-b border-border bg-surface-soft px-5 py-2.5 text-xs font-medium">
              <span className="text-primary">{t('stepAccountType')}</span>
              <span className="text-muted-foreground">/</span>
              <span className="text-primary">{t('stepBasic')}</span>
              {isProvider && (
                <>
                  <span className="text-muted-foreground">/</span>
                  <span className="text-brand-teal">{t('stepProvider')}</span>
                </>
              )}
            </div>
            <form onSubmit={handleSubmit} noValidate>
              <div className="max-h-[calc(100vh-16rem)] space-y-5 overflow-y-auto p-5">
                {/* Compact 2-column grid: basic fields */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="displayName">{t('fullName')} *</Label>
                    <Input
                      {...fieldProps('displayName')}
                      autoComplete="name"
                      placeholder={t('fullNamePlaceholder')}
                      value={values.displayName}
                      onChange={(e) => updateField('displayName', e.target.value)}
                      required
                    />
                    <FieldError id="displayName-error">{errors.displayName && t(errors.displayName)}</FieldError>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="email">{t('email')} *</Label>
                    <Input
                      {...fieldProps('email')}
                      type="email"
                      autoComplete="email"
                      placeholder={t('emailPlaceholder')}
                      value={values.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      required
                    />
                    <FieldError id="email-error">{errors.email && t(errors.email)}</FieldError>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="password">{t('password')} *</Label>
                    <Input
                      {...fieldProps('password')}
                      type="password"
                      autoComplete="new-password"
                      value={values.password}
                      onChange={(e) => updateField('password', e.target.value)}
                      required
                    />
                    <FieldError id="password-error">{errors.password && t(errors.password)}</FieldError>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="confirmPassword">{t('confirmPassword')} *</Label>
                    <Input
                      {...fieldProps('confirmPassword')}
                      type="password"
                      autoComplete="new-password"
                      value={values.confirmPassword}
                      onChange={(e) => updateField('confirmPassword', e.target.value)}
                      required
                    />
                    <FieldError id="confirmPassword-error">
                      {errors.confirmPassword && t(errors.confirmPassword)}
                    </FieldError>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="phone">{t('phone')}</Label>
                    <Input
                      {...fieldProps('phone')}
                      type="tel"
                      autoComplete="tel"
                      placeholder={t('phonePlaceholder')}
                      value={values.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                    />
                    <FieldError id="phone-error">{errors.phone && t(errors.phone)}</FieldError>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="jobTitle">{t('jobTitle')} *</Label>
                    <Input
                      {...fieldProps('jobTitle')}
                      autoComplete="organization-title"
                      placeholder={t('jobTitlePlaceholder')}
                      value={values.jobTitle}
                      onChange={(e) => updateField('jobTitle', e.target.value)}
                      required
                    />
                    <FieldError id="jobTitle-error">{errors.jobTitle && t(errors.jobTitle)}</FieldError>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="organization">{t('organization')}</Label>
                    <Input
                      {...fieldProps('organization')}
                      autoComplete="organization"
                      value={values.organization}
                      onChange={(e) => updateField('organization', e.target.value)}
                    />
                    <FieldError id="organization-error">
                      {errors.organization && t(errors.organization)}
                    </FieldError>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="preferredLocale">{t('preferredLocale')} *</Label>
                    <Select
                      {...fieldProps('preferredLocale')}
                      value={values.preferredLocale}
                      onChange={(e) => {
                        updateField('preferredLocale', e.target.value);
                        setLanguage(e.target.value as 'vi' | 'en' | 'ja');
                      }}
                    >
                      <option value="vi">Tiếng Việt</option>
                      <option value="en">English</option>
                      <option value="ja">日本語</option>
                    </Select>
                    <FieldError id="preferredLocale-error">
                      {errors.preferredLocale && t(errors.preferredLocale)}
                    </FieldError>
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="bio">{t('bio')} ({values.bio.length}/300)</Label>
                    <Textarea
                      {...fieldProps('bio')}
                      placeholder={t('bioPlaceholder')}
                      maxLength={300}
                      className="min-h-14"
                      value={values.bio}
                      onChange={(e) => updateField('bio', e.target.value)}
                    />
                    <FieldError id="bio-error">{errors.bio && t(errors.bio)}</FieldError>
                  </div>
                </div>

                {/* Provider-only section: visually and structurally distinct */}
                {isProvider && (
                  <div className="space-y-3 rounded-lg border border-brand-teal/40 bg-brand-teal/5 p-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <BriefcaseBusiness className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                      {t('providerOnlyNotice')}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {providerOnly.slice(0, 5).map((field) => {
                        const isLong = field === 'serviceCategories' || field === 'portfolioUrl' || field === 'websiteUrl';
                        return (
                          <div key={field} className={`space-y-1 ${isLong ? 'sm:col-span-2' : ''}`}>
                            <Label htmlFor={field}>{t(field as RegisterField & 'studioName')} *</Label>
                            <Input
                              {...fieldProps(field)}
                              value={String(values[field])}
                              placeholder={
                                field === 'studioName'
                                  ? t('studioNamePlaceholder')
                                  : field === 'taxCode'
                                    ? t('taxCodePlaceholder')
                                    : field === 'portfolioUrl'
                                      ? t('portfolioUrlPlaceholder')
                                      : field === 'websiteUrl'
                                        ? t('websiteUrlPlaceholder')
                                        : t('serviceCategoriesPlaceholder')
                              }
                              onChange={(e) => updateField(field, e.target.value as never)}
                            />
                            <FieldError id={`${field}-error`}>
                              {errors[field] && t(errors[field]!)}
                            </FieldError>
                          </div>
                        );
                      })}
                      <div className="space-y-1 sm:col-span-2">
                        <label className="flex cursor-pointer items-start gap-2 text-xs text-foreground">
                          <input
                            id="providerAgreement"
                            type="checkbox"
                            checked={values.providerAgreement}
                            aria-invalid={Boolean(errors.providerAgreement)}
                            onChange={(e) => updateField('providerAgreement', e.target.checked)}
                            onBlur={() => handleBlur('providerAgreement')}
                            className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
                          />
                          <span>{t('providerAgreement')} *</span>
                        </label>
                        <FieldError id="providerAgreement-error">
                          {errors.providerAgreement && t(errors.providerAgreement)}
                        </FieldError>
                      </div>
                    </div>
                  </div>
                )}

                {/* Terms */}
                <div className="space-y-1">
                  <label className="flex cursor-pointer items-start gap-2.5 text-xs text-foreground">
                    <input
                      id="acceptTerms"
                      type="checkbox"
                      checked={values.acceptTerms}
                      aria-invalid={Boolean(errors.acceptTerms)}
                      onChange={(e) => updateField('acceptTerms', e.target.checked)}
                      onBlur={() => handleBlur('acceptTerms')}
                      className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
                    />
                    <span>{t('acceptTerms')} *</span>
                  </label>
                  <FieldError id="acceptTerms-error">{errors.acceptTerms && t(errors.acceptTerms)}</FieldError>
                </div>
              </div>

              {/* Sticky footer: no full-screen scroll needed */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-soft px-5 py-3">
                <div className="flex items-center gap-3">
                  <Button type="submit" disabled={submitting} variant={isProvider ? 'teal' : 'default'}>
                    {submitting ? t('saving') : t('registerSubmit')}
                  </Button>
                  <Link href="/login" className="text-xs font-medium text-primary hover:underline">
                    {t('backToLogin')}
                  </Link>
                </div>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <Sparkles className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                </span>
              </div>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
