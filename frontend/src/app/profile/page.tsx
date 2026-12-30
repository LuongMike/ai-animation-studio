'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, ShieldCheck, UserRound } from 'lucide-react';

import { useI18n } from '@/components/auth/i18n-provider';
import { RequireAuth } from '@/components/auth/require-auth';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldError } from '@/components/ui/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { apiClient } from '@/services/api-client';
import { useAuthStore } from '@/stores/auth-store';
import type { Language } from '@/stores/preferences-store';

export default function ProfilePage() {
  const { t, setLanguage } = useI18n();
  const user = useAuthStore((state) => state.user);
  const setSession = useAuthStore((state) => state.setSession);
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [preferredLocale, setPreferredLocale] = useState(user?.locale ?? 'vi');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [jobTitle, setJobTitle] = useState(user?.jobTitle ?? '');
  const [organization, setOrganization] = useState(user?.organization ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Sync form when the session user is hydrated via refresh cookie after reload.
  const profileKey = user
    ? `${user.id}|${user.displayName}|${user.locale}|${user.phone ?? ''}|${user.jobTitle ?? ''}|${user.organization ?? ''}|${user.bio ?? ''}`
    : '';
  const [syncedKey, setSyncedKey] = useState('');
  useEffect(() => {
    if (profileKey && profileKey !== syncedKey && user) {
      const frame = requestAnimationFrame(() => {
        setSyncedKey(profileKey);
        setDisplayName(user.displayName);
        setPreferredLocale(user.locale || 'vi');
        setPhone(user.phone ?? '');
        setJobTitle(user.jobTitle ?? '');
        setOrganization(user.organization ?? '');
        setBio(user.bio ?? '');
      });
      return () => cancelAnimationFrame(frame);
    }
    return undefined;
  }, [profileKey, syncedKey, user]);

  const validateProfile = () => {
    const trimmed = displayName.trim();
    if (trimmed.length < 2) return t('nameTooShort');
    if (trimmed.length > 100) return t('nameTooLong');
    if (jobTitle.trim().length > 100) return t('nameTooLong');
    if (organization.trim().length > 100) return t('organizationTooLong');
    if (bio.trim().length > 300) return t('bioTooLong');
    return null;
  };

  const handleProfile = async (event: FormEvent) => {
    event.preventDefault();
    const validationError = validateProfile();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setMessage(null);
    try {
      const updated = await apiClient.updateProfile({
        displayName: displayName.trim(),
        locale: preferredLocale,
        phone: phone.trim() || null,
        jobTitle: jobTitle.trim(),
        organization: organization.trim() || null,
        bio: bio.trim() || null,
      });
      if (useAuthStore.getState().accessToken) {
        setSession({
          accessToken: useAuthStore.getState().accessToken!,
          tokenType: 'Bearer',
          expiresIn: 900,
          user: updated,
        });
      }
      setLanguage(preferredLocale as Language);
      setMessage(t('profileUpdated'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error'));
    }
  };

  const handlePassword = async (event: FormEvent) => {
    event.preventDefault();
    if (!currentPassword) {
      setError(t('currentPasswordRequired'));
      return;
    }
    if (newPassword.length < 8) {
      setError(t('passwordTooShort'));
      return;
    }
    if (newPassword.length > 128) {
      setError(t('passwordTooLong'));
      return;
    }
    if (!/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError(t('passwordWeak'));
      return;
    }
    setError(null);
    setMessage(null);
    try {
      await apiClient.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setMessage(t('passwordChanged'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error'));
    }
  };

  return (
    <RequireAuth>
      <div className="mx-auto h-full w-full max-w-5xl space-y-6 overflow-y-auto px-6 py-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">{t('profileTitle')}</h1>
          <p className="text-sm text-muted-foreground">{t('profileSubtitle')}</p>
        </div>

        {message && (
          <Alert variant="success" className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {message}
          </Alert>
        )}
        {error && (
          <Alert variant="error" className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </Alert>
        )}

        {user && (
          <Card variant="soft">
            <CardContent className="flex flex-wrap items-center gap-3 pt-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-full brand-gradient text-primary-foreground">
                <UserRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold">{user.displayName}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
              <div className="ml-auto flex flex-wrap gap-1.5">
                <Badge variant={user.status === 'ACTIVE' ? 'success' : 'warning'}>
                  {user.status === 'ACTIVE' ? t('statusActive') : t('statusSuspended')}
                </Badge>
                {user.roles.map((role) => (
                  <Badge key={role} variant="teal">{role}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card variant="elevated">
          <CardHeader>
            <CardTitle>{t('updateProfile')}</CardTitle>
            <CardDescription>{t('profileSubtitle')}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleProfile} noValidate className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profile-displayName">{t('fullName')}</Label>
                <Input
                  id="profile-displayName"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-locale">{t('preferredLocale')}</Label>
                <Select
                  id="profile-locale"
                  value={preferredLocale}
                  onChange={(e) => setPreferredLocale(e.target.value)}
                >
                  <option value="vi">Tiáº¿ng Viá»‡t</option>
                  <option value="en">English</option>
                  <option value="ja">æ—¥æœ¬èªž</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-phone">{t('phone')}</Label>
                <Input id="profile-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-jobTitle">{t('jobTitle')}</Label>
                <Input
                  id="profile-jobTitle"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-organization">{t('organization')}</Label>
                <Input
                  id="profile-organization"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="profile-bio">{t('bio')} ({bio.length}/300)</Label>
                <Textarea
                  id="profile-bio"
                  value={bio}
                  maxLength={300}
                  onChange={(e) => setBio(e.target.value)}
                />
                <FieldError>{bio.length > 300 ? t('bioTooLong') : undefined}</FieldError>
              </div>
              <div className="sm:col-span-2">
                <Button type="submit">{t('updateProfile')}</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {user && (
          <Card variant="default">
            <CardHeader>
              <CardTitle>{t('permissionsLabel')}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-1.5">
              {user.permissions.map((permission) => (
                <Badge key={permission} variant="info">{permission}</Badge>
              ))}
            </CardContent>
          </Card>
        )}

        <Card variant="default">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
              {t('changePassword')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePassword} noValidate className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="currentPassword">{t('currentPassword')}</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="newPassword">{t('newPassword')}</Label>
                <Input
                  id="newPassword"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit">{t('changePasswordSubmit')}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </RequireAuth>
  );
}

