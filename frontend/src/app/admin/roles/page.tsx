'use client';

import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, ShieldCheck, Trash2, UserRound } from 'lucide-react';

import { useI18n } from '@/components/auth/i18n-provider';
import { RequireAuth } from '@/components/auth/require-auth';
import { DataTableDialog } from '@/components/shared/data-table';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatEnumLabel, formatPermissionDescription, formatPermissionLabel } from '@/config/i18n';
import { apiClient } from '@/services/api-client';
import type { TranslationKey } from '@/config/i18n';
import { ApiError } from '@/types/api';
import type { Language } from '@/stores/preferences-store';
import type { PagedResponse, PermissionRequest, RolePermissionMatrix, UserPermissionsResponse, UserSummary } from '@/types/auth';

type PermissionEntry = RolePermissionMatrix['permissions'][number];
const PROTECTED_CODE = 'admin:permissions:write';

const PERMISSION_GROUPS = [
  { key: 'project', labelKey: 'rolesGroup_project' },
  { key: 'asset', labelKey: 'rolesGroup_asset' },
  { key: 'marketplace', labelKey: 'rolesGroup_marketplace' },
  { key: 'moderation', labelKey: 'rolesGroup_moderation' },
  { key: 'profile', labelKey: 'rolesGroup_profile' },
  { key: 'credential', labelKey: 'rolesGroup_credential' },
  { key: 'admin', labelKey: 'rolesGroup_admin' },
  { key: 'report', labelKey: 'rolesGroup_report' },
] as const;

const PERMISSION_ACTIONS = [
  { key: 'read', labelKey: 'rolesAction_read' },
  { key: 'write', labelKey: 'rolesAction_write' },
  { key: 'manage', labelKey: 'rolesAction_manage' },
  { key: 'delete', labelKey: 'rolesAction_delete' },
  { key: 'approve', labelKey: 'rolesAction_approve' },
] as const;

type FormError = { title: string; hint?: string } | null;
function describeApiError(err: unknown, translate: (key: TranslationKey) => string): FormError {
  const code = err instanceof ApiError ? err.code : null;
  const key = 'rolesError_' + code;
  const translated = translate(key as TranslationKey);
  if (translated !== key) return { title: translated };
  return {
    title: err instanceof Error && err.message ? err.message : translate('error'),
    hint: translate('rolesFormIntro' as TranslationKey),
  };
}

const ROLES = ['USER', 'PROVIDER', 'MODERATOR', 'ADMIN'] as const;
const EMPTY_MATRIX: RolePermissionMatrix = { roles: [...ROLES], permissions: [], assignments: [] };
const EMPTY_USERS: PagedResponse<UserSummary> = {
  content: [], totalElements: 0, totalPages: 0, number: 0, size: 100,
};

type Section = 'role' | 'account' | 'catalog';

export default function AdminRolesPage() {
  const { t, language } = useI18n();
  const lang = language as Language;

  const [section, setSection] = useState<Section>('role');



  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Role tab
  const [selectedRole, setSelectedRole] = useState<string>('ADMIN');
  const [roleDraft, setRoleDraft] = useState<string[]>([]);
  const [roleSearch, setRoleSearch] = useState('');

  // Account tab
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [accountPerms, setAccountPerms] = useState<UserPermissionsResponse | null>(null);
  const [accountDraft, setAccountDraft] = useState<string[]>([]);
  const [accountSearch, setAccountSearch] = useState('');

  // Catalog tab & permission form
  const [catalogSearch, setCatalogSearch] = useState('');
  const [editingPermission, setEditingPermission] = useState<PermissionEntry | null>(null);
  const [showPermissionForm, setShowPermissionForm] = useState(false);
  const [formGroup, setFormGroup] = useState<string>('project');
  const [customGroup, setCustomGroup] = useState('');
  const [formAction, setFormAction] = useState<string>('read');
  const [permName, setPermName] = useState('');
  const [permDesc, setPermDesc] = useState('');
  const [formError, setFormError] = useState<FormError>(null);

  const [settled, setSettled] = useState<{
    key: string;
    matrix: RolePermissionMatrix;
    users: PagedResponse<UserSummary>;
    error: string | null;
  }>({ key: '', matrix: EMPTY_MATRIX, users: EMPTY_USERS, error: null });
  const [reloadToken, setReloadToken] = useState(0);
  const requestKey = `matrix|${reloadToken}`;
  const matrix = settled.matrix;
  const users = settled.users;
  const error = settled.key === requestKey ? settled.error : null;

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiClient.getPermissionMatrix(),
      apiClient.listUsers({ page: 0, size: 100, sort: 'displayName,asc' }),
    ]).then(([nextMatrix, nextUsers]) => {
      if (!cancelled) setSettled({ key: requestKey, matrix: nextMatrix, users: nextUsers, error: null });
    }).catch((err: unknown) => {
      if (!cancelled) setSettled({
        key: requestKey, matrix: EMPTY_MATRIX, users: EMPTY_USERS,
        error: err instanceof Error ? err.message : t('error'),
      });
    });
    return () => { cancelled = true; };
  }, [requestKey, t]);

  const reload = () => setReloadToken((n) => n + 1);

  const permissions = matrix?.permissions ?? [];
  const roleGrants = useMemo(
    () => new Set((matrix?.assignments ?? []).filter((a) => a.role === selectedRole).map((a) => a.permission)),
    [matrix, selectedRole],
  );
  const roleDraftSet = useMemo(() => new Set(roleDraft), [roleDraft]);
  const accountDraftSet = useMemo(() => new Set(accountDraft), [accountDraft]);
  const roleInherited = useMemo(() => new Set(accountPerms?.roles.flatMap(
    (r) => (matrix?.assignments ?? []).filter((a) => a.role === r).map((a) => a.permission)) ?? []),
  [accountPerms, matrix]);

  const selectRole = (role: string) => {
    setSelectedRole(role);
    setRoleDraft([...roleGrants]);
    setRoleSearch('');
    setSuccess(null);
  };

  const selectAccount = async (id: string) => {
    setSelectedUserId(id);
    setSuccess(null);
    if (!id) {
      setAccountPerms(null);
      setAccountDraft([]);
      return;
    }
    try {
      const response = await apiClient.getUserPermissions(id);
      setAccountPerms(response);
      setAccountDraft(response.permissions);
      setAccountSearch('');
    } catch {

    }
  };

  const saveRolePermissions = async () => {
    setBusy(true);
    try {
      const next = await apiClient.updateRolePermissions(selectedRole, { permissions: roleDraft });
      setSettled((prev) => ({ ...prev, matrix: next }));
      setSuccess(t('rolesSaveSuccess').replace('{role}', formatEnumLabel(lang, 'role', selectedRole)));

    } catch (err) {
      setFormError(describeApiError(err, t));
    } finally {
      setBusy(false);
    }
  };

  const saveAccountPermissions = async () => {
    if (!selectedUserId) return;
    setBusy(true);
    try {
      const updated = await apiClient.updateUserPermissions(selectedUserId, { permissions: accountDraft });
      setAccountPerms(updated);
      setAccountDraft(updated.permissions);
      setSuccess(t('rolesAccountSaveSuccess'));

      reload();
    } catch (err) {
      setFormError(describeApiError(err, t));
    } finally {
      setBusy(false);
    }
  };

  const openCreate = () => {
    setEditingPermission(null);
    setFormGroup('project');
    setCustomGroup('');
    setFormAction('read');
    setPermName('');
    setPermDesc('');
    setFormError(null);
    setShowPermissionForm(true);
  };

  const openEdit = (entry: PermissionEntry) => {
    setEditingPermission(entry);
    const [group, ...rest] = entry.code.split(':');
    setFormGroup(group || 'project');
    setCustomGroup('');
    setFormAction(rest.join(':') || 'read');
    setPermName(entry.displayName);
    setPermDesc(entry.description);
    setFormError(null);
    setShowPermissionForm(true);
  };

  const resolvedGroup = formGroup === 'custom' ? customGroup.trim().toLowerCase().replace(/s+/g, '_') : formGroup;
  const generatedCode = resolvedGroup && formAction ? resolvedGroup + ':' + formAction : '';
  const suggestedName = generatedCode ? formatPermissionLabel(lang, generatedCode) : '';
  const suggestedDesc = generatedCode ? formatPermissionDescription(lang, generatedCode, '') : '';
  const codeExists = !editingPermission && permissions.some((p) => p.code === generatedCode);

  const submitPermission = async () => {
    setFormError(null);
    setBusy(true);
    try {
      const body: PermissionRequest = {
        code: editingPermission ? undefined : generatedCode,
        displayName: permName.trim() || suggestedName,
        description: permDesc.trim() || suggestedDesc,
      };
      const next = editingPermission
        ? await apiClient.updatePermission(editingPermission.code, body)
        : await apiClient.createPermission(body);
      setSettled((prev) => ({ ...prev, matrix: next }));
      setShowPermissionForm(false);
      setSuccess(t(editingPermission ? 'rolesUpdateSuccess' : 'rolesCreateSuccess'));
    } catch (err) {
      setFormError(describeApiError(err, t));
    } finally {
      setBusy(false);
    }
  };

  const removePermission = async (entry: PermissionEntry) => {
    if (entry.code === PROTECTED_CODE) return;
    if (!window.confirm(t('rolesConfirmDelete'))) return;
    setBusy(true);
    try {
      const next = await apiClient.deletePermission(entry.code);
      setSettled((prev) => ({ ...prev, matrix: next }));
      setSuccess(t('rolesDeleteSuccess'));

      if (selectedUserId) await selectAccount(selectedUserId);
    } catch (err) {
      setFormError(describeApiError(err, t));
    } finally {
      setBusy(false);
    }
  };

  const filteredPermissions = (query: string) => {
    const needle = query.trim().toLowerCase();
    return permissions.filter((p) =>
      !needle
      || p.displayName.toLowerCase().includes(needle)
      || p.description.toLowerCase().includes(needle)
      || formatPermissionLabel(lang, p.code).toLowerCase().includes(needle));
  };

  return (
    <RequireAuth permission="admin:permissions:write">
      <div className="mx-auto h-full w-full max-w-none space-y-5 overflow-y-auto px-6 py-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">{t('rolesTitle')}</h1>
            <p className="text-sm text-muted-foreground">{t('rolesSubtitle')}</p>
          </div>
          <Button type="button" size="sm" onClick={openCreate} className="gap-1.5">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t('rolesCreatePermission')}
          </Button>
        </div>

        {error && <Alert variant="error">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}

        {/* Section switcher */}
        <div className="flex flex-wrap gap-2">
          {([
            { id: 'role' as Section, key: 'rolesTabRole' as const, icon: ShieldCheck },
            { id: 'account' as Section, key: 'rolesTabAccount' as const, icon: UserRound },
            { id: 'catalog' as Section, key: 'rolesTabCatalog' as const, icon: Plus },
          ]).map((tab) => {
            const Icon = tab.icon;
            return (
              <Button
                key={tab.id}
                type="button"
                variant={section === tab.id ? 'default' : 'outline'}
                size="sm"
                className="gap-1.5"
                onClick={() => { setSection(tab.id); setSuccess(null); }}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {t(tab.key)}
              </Button>
            );
          })}
        </div>

        {section === 'role' && (
          <Card>
            <CardHeader className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-muted-foreground">{t('rolesSelectRole')}</span>
                <select
                  aria-label={t('rolesSelectRole')}
                  value={selectedRole}
                  onChange={(e) => selectRole(e.target.value)}
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {(matrix?.roles.length ? matrix.roles : [...ROLES]).map((r) => (
                    <option key={r} value={r}>{formatEnumLabel(lang, 'role', r)}</option>
                  ))}
                </select>
                <Badge variant="info">{t('rolesPermissionCount').replace('{total}', String(roleDraft.length))}</Badge>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  value={roleSearch}
                  onChange={(e) => setRoleSearch(e.target.value)}
                  placeholder={t('rolesSearchPermission')}
                  className="h-9 w-full rounded-md border border-input bg-background pl-8 pr-3 text-sm"
                />
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredPermissions(roleSearch).map((p) => (
                  <label
                    key={p.code}
                    className={'flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors ' + (roleDraftSet.has(p.code) ? 'border-primary/40 bg-primary/5' : 'border-border bg-card')}
                  >
                    <input
                      type="checkbox"
                      checked={roleDraftSet.has(p.code)}
                      disabled={selectedRole === 'ADMIN' && p.code === PROTECTED_CODE}
                      onChange={(e) => setRoleDraft((prev) =>
                        e.target.checked ? [...prev, p.code] : prev.filter((c) => c !== p.code))}
                      className="mt-0.5 h-4 w-4 accent-primary"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">
                        {p.displayName && p.displayName !== p.code
                          ? p.displayName
                          : formatPermissionLabel(lang, p.code)}
                      </span>
                      <span className="block text-xs text-muted-foreground">{formatPermissionDescription(lang, p.code, p.description)}</span>
                    </span>
                  </label>
                ))}
              </div>
              <div className="mt-4 flex justify-end">
                <Button type="button" disabled={busy} onClick={() => void saveRolePermissions()}>
                  {t('tableSave')}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {section === 'account' && (
          <Card>
            <CardHeader className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-muted-foreground">{t('rolesAccountLabel')}</span>
                <select
                  aria-label={t('rolesAccountLabel')}
                  value={selectedUserId}
                  onChange={(e) => void selectAccount(e.target.value)}
                  className="h-9 min-w-[260px] rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">{t('rolesSelectAccount')}</option>
                  {users.content.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.displayName} ({u.email}) — {u.roles.map((r) => formatEnumLabel(lang, 'role', r)).join(', ')}
                    </option>
                  ))}
                </select>
                {accountPerms && (
                  <Badge variant="info">{t('rolesPermissionCount').replace('{total}', String(accountDraft.length))}</Badge>
                )}
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  value={accountSearch}
                  onChange={(e) => setAccountSearch(e.target.value)}
                  placeholder={t('rolesSearchPermission')}
                  className="h-9 w-full rounded-md border border-input bg-background pl-8 pr-3 text-sm"
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-4 p-4">
              {accountPerms ? (
                <>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{t('tableColRole')}:</span>
                    {accountPerms.roles.map((r) => (
                      <Badge key={r} variant="teal">{formatEnumLabel(lang, 'role', r)}</Badge>
                    ))}
                    <span className="ml-2">{t('rolesInheritedHint')}</span>
                    <span className="ml-2">{t('rolesOverrideHint')}</span>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {filteredPermissions(accountSearch).map((p) => {
                      const inherited = roleInherited.has(p.code);
                      const checked = accountDraftSet.has(p.code);
                      return (
                        <label
                          key={p.code}
                          className={'flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors ' + (checked ? 'border-primary/40 bg-primary/5' : 'border-border bg-card')}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={selectedUserId === accountPerms.userId && p.code === PROTECTED_CODE
                              && accountPerms.roles.includes('ADMIN')}
                            onChange={(e) => setAccountDraft((prev) =>
                              e.target.checked ? [...prev, p.code] : prev.filter((c) => c !== p.code))}
                            className="mt-0.5 h-4 w-4 accent-primary"
                          />
                          <span className="min-w-0">
                            <span className="block text-sm font-medium">
                              {p.displayName && p.displayName !== p.code
                                ? p.displayName : formatPermissionLabel(lang, p.code)}
                            </span>
                            <span className="block text-xs text-muted-foreground">{formatPermissionDescription(lang, p.code, p.description)}</span>
                            <span className="mt-1 block text-[10px] font-medium text-primary">
                              {inherited ? t('rolesInheritedHint') : t('rolesOverrideHint')}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <div className="flex justify-end">
                    <Button type="button" disabled={busy} onClick={() => void saveAccountPermissions()}>
                      {t('rolesSaveAccount')}
                    </Button>
                  </div>
                </>
              ) : (
                <p className="py-10 text-center text-sm text-muted-foreground">{t('rolesSelectAccount')}</p>
              )}
            </CardContent>
          </Card>
        )}

        {section === 'catalog' && (
          <Card>
            <CardHeader className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="text-base">{t('rolesTabCatalog')}</CardTitle>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder={t('rolesSearchPermission')}
                  className="h-9 w-full rounded-md border border-input bg-background pl-8 pr-3 text-sm"
                />
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredPermissions(catalogSearch).map((p) => (
                  <div key={p.code} className="flex flex-col justify-between gap-2 rounded-lg border border-border p-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium">{p.displayName && p.displayName !== p.code ? p.displayName : formatPermissionLabel(lang, p.code)}</p>
                        {p.code === PROTECTED_CODE && <Badge variant="outline" className="text-[10px]">{t('rolesProtectedPermission')}</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground">{formatPermissionDescription(lang, p.code, p.description)}</p>
                    </div>
                    <div className="flex justify-end gap-1.5">
                      <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => openEdit(p)}>
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('tableEdit')}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="gap-1 text-destructive"
                        disabled={p.code === PROTECTED_CODE || busy}
                        onClick={() => void removePermission(p)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('rolesDeletePermission')}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {showPermissionForm && (
        <DataTableDialog
          title={t(editingPermission ? 'rolesEditPermission' : 'rolesCreatePermission')}
          icon={<ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />}
          onClose={() => setShowPermissionForm(false)}
        >
          <div className="space-y-4">
            <p className="rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-foreground">
              {t(editingPermission ? 'rolesFormEditIntro' : 'rolesFormIntro')}
            </p>
            {formError && (
              <Alert variant="error">
                <span className="font-medium">{formError.title}</span>
                {formError.hint && <span className="ml-2 text-xs">{formError.hint}</span>}
              </Alert>
            )}

            {!editingPermission ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-foreground">{t('rolesFormGroup')}</span>
                    <select
                      aria-label={t('rolesFormGroup')}
                      value={formGroup}
                      onChange={(e) => { setFormGroup(e.target.value); setFormError(null); }}
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      {PERMISSION_GROUPS.map((g) => (
                        <option key={g.key} value={g.key}>{t(g.labelKey)}</option>
                      ))}
                      <option value="custom">{t('rolesFormCustomGroup')}</option>
                    </select>
                    <span className="block text-xs text-muted-foreground">{t('rolesFormGroupHint')}</span>
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-foreground">{t('rolesFormAction')}</span>
                    <select
                      aria-label={t('rolesFormAction')}
                      value={formAction}
                      onChange={(e) => { setFormAction(e.target.value); setFormError(null); }}
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      {PERMISSION_ACTIONS.map((a) => (
                        <option key={a.key} value={a.key}>{t(a.labelKey)}</option>
                      ))}
                    </select>
                    <span className="block text-xs text-muted-foreground">{t('rolesFormActionHint')}</span>
                  </label>
                </div>
                {formGroup === 'custom' && (
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-foreground">{t('rolesFormCustomGroupLabel')}</span>
                    <input
                      value={customGroup}
                      onChange={(e) => { setCustomGroup(e.target.value); setFormError(null); }}
                      placeholder="report"
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    />
                  </label>
                )}
                <div className="rounded-lg border border-dashed border-border bg-surface-soft/60 p-3">
                  <p className="text-xs font-medium text-muted-foreground">{t('rolesFormPreview')}</p>
                  <p className="mt-1 text-sm font-medium">{suggestedName || '—'}</p>
                  <p className="text-xs text-muted-foreground">{suggestedDesc || t('rolesFormAutoCode')}</p>
                </div>
                {codeExists && (
                  <Alert variant="error">{t('rolesError_PERMISSION_EXISTS')}</Alert>
                )}
              </>
            ) : null}

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-foreground">{t('rolesFormName')}</span>
              <input
                value={permName}
                onChange={(e) => setPermName(e.target.value)}
                placeholder={suggestedName || t('rolesFormName')}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              />
              <span className="block text-xs text-muted-foreground">{t('rolesFormNameHint')}</span>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-foreground">{t('rolesFormDesc')}</span>
              <input
                value={permDesc}
                onChange={(e) => setPermDesc(e.target.value)}
                placeholder={suggestedDesc || t('rolesFormDescHint')}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              />
              <span className="block text-xs text-muted-foreground">{t('rolesFormDescHint')}</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowPermissionForm(false)}>
                {t('cancel')}
              </Button>
              <Button
                type="button"
                disabled={busy || codeExists || (!editingPermission && !generatedCode)}
                onClick={() => void submitPermission()}
              >
                {t('tableSave')}
              </Button>
            </div>
          </div>
        </DataTableDialog>
      )}
    </RequireAuth>
  );
}
