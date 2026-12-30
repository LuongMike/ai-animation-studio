'use client';

import { useEffect, useState } from 'react';
import { Pencil, ShieldCheck, UserRound } from 'lucide-react';

import { useI18n } from '@/components/auth/i18n-provider';
import { formatEnumLabel, formatPermissionLabel } from '@/config/i18n';
import { RequireAuth } from '@/components/auth/require-auth';
import { DataTable, DataTableDialog, DATA_TABLE_PAGE_SIZE } from '@/components/shared/data-table';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { apiClient } from '@/services/api-client';
import { useAuthStore } from '@/stores/auth-store';
import type { DataTableColumn, DataTableRowAction, DataTableSelectFilter, DataTableTab } from '@/components/shared/data-table';
import type { Language } from '@/stores/preferences-store';
import type { PagedResponse, UserSummary } from '@/types/auth';

const ROLES = ['USER', 'PROVIDER', 'MODERATOR', 'ADMIN'] as const;
const EMPTY_PAGE: PagedResponse<UserSummary> = {
  content: [],
  totalElements: 0,
  totalPages: 0,
  number: 0,
  size: DATA_TABLE_PAGE_SIZE,
};

type SortOption = 'displayName,asc' | 'displayName,desc' | 'createdAt,desc' | 'createdAt,asc';

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: '2-digit' });
}

/**
 * Canonical data-heavy page (Quản lý người dùng).
 * Any future data-rich screen should reuse `DataTable` with the same toolbar,
 * 10-row pagination, and row action pattern.
 */
export default function AdminUsersPage() {
  const { t, language } = useI18n();
  const lang: Language = language;
  const currentUser = useAuthStore((state) => state.user);
  const [page, setPage] = useState(0);
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState<SortOption>('createdAt,desc');
  const [keyword, setKeyword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editing, setEditing] = useState<UserSummary | null>(null);
  const [editRoles, setEditRoles] = useState<string[]>([]);
  const [details, setDetails] = useState<UserSummary | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestKey = `${page}|${keyword}|${status}|${role}|${sort}|${reloadToken}`;

  const [settled, setSettled] = useState<{
    key: string;
    data: PagedResponse<UserSummary>;
    error: string | null;
  }>({ key: '', data: EMPTY_PAGE, error: null });

  useEffect(() => {
    let cancelled = false;
    apiClient
      .listUsers({
        page,
        size: DATA_TABLE_PAGE_SIZE,
        keyword: keyword || undefined,
        status: status || undefined,
        role: role || undefined,
        sort,
      })
      .then((result) => {
        if (!cancelled) setSettled({ key: requestKey, data: result, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setSettled({
            key: requestKey,
            data: EMPTY_PAGE,
            error: err instanceof Error ? err.message : t('error'),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [requestKey, page, keyword, status, role, sort, t]);

  const loading = settled.key !== requestKey;
  const data = settled.data;
  const fetchError = settled.key === requestKey ? settled.error : null;

  const canEditRoles = currentUser?.permissions.includes('admin:roles:write') ?? false;
  const canManageStatus = currentUser?.permissions.includes('admin:users:write') ?? false;

  const openEdit = (user: UserSummary) => {
    setEditing(user);
    setEditRoles(user.roles);
    setActionError(null);
    setMessage(null);
  };

  const saveRoles = async () => {
    if (!editing || editRoles.length === 0) return;
    try {
      await apiClient.updateUserRoles(editing.id, { roles: editRoles });
      setMessage(t('tableSaved'));
      setEditing(null);
      setReloadToken((n) => n + 1);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t('error'));
    }
  };

  const toggleStatus = async (user: UserSummary) => {
    try {
      if (user.status === 'ACTIVE') {
        await apiClient.suspendUser(user.id);
      } else {
        await apiClient.reactivateUser(user.id);
      }
      setMessage(t('tableSaved'));
      setReloadToken((n) => n + 1);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t('error'));
    }
  };

  const tabs: DataTableTab[] = [
    { value: '', label: t('tableAllRoles') },
    ...ROLES.map((r) => ({ value: r, label: formatEnumLabel(lang, 'role', r) })),
  ];

  const filters: DataTableSelectFilter[] = [
    {
      key: 'status',
      label: t('tableStatus'),
      options: [
        { value: '', label: t('tableAllStatuses') },
        { value: 'ACTIVE', label: t('statusActive') },
        { value: 'SUSPENDED', label: t('statusSuspended') },
      ],
    },
  ];

  const sortOptions = [
    { value: 'createdAt,desc', label: t('tableSortNewest') },
    { value: 'createdAt,asc', label: t('tableSortOldest') },
    { value: 'displayName,asc', label: t('tableSortNameAsc') },
    { value: 'displayName,desc', label: t('tableSortNameDesc') },
  ];

  const columns: DataTableColumn<UserSummary>[] = [
    {
      key: 'user',
      header: t('tableColUser'),
      render: (user) => (
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UserRound className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-medium">{user.displayName}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'roles',
      header: t('tableColRole'),
      render: (user) => (
        <div className="flex flex-wrap gap-1">
          {user.roles.map((r) => (
            <Badge key={r} variant="teal" className="text-[10px]">
              {formatEnumLabel(lang, 'role', r)}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      key: 'status',
      header: t('tableColStatus'),
      render: (user) => (
        <Badge variant={user.status === 'ACTIVE' ? 'success' : 'warning'}>
          {user.status === 'ACTIVE' ? t('statusActive') : t('statusSuspended')}
        </Badge>
      ),
    },
    {
      key: 'createdAt',
      header: t('tableColCreated'),
      render: (user) => (
        <span className="text-xs text-muted-foreground">{formatDate(user.createdAt)}</span>
      ),
    },
  ];

  const baseActions: DataTableRowAction<UserSummary>[] = [
    {
      label: t('tableEdit'),
      icon: <Pencil className="h-3.5 w-3.5" aria-hidden="true" />,
      variant: 'outline',
      onClick: openEdit,
    },
    {
      label: t('tableDetails'),
      variant: 'ghost',
      onClick: (user) => setDetails(user),
    },
  ];

  const actionsForRow = (user: UserSummary): DataTableRowAction<UserSummary>[] => [
    ...baseActions,
    ...(canManageStatus
      ? [
          {
            label: user.status === 'ACTIVE' ? t('suspend') : t('reactivate'),
            variant: (user.status === 'ACTIVE' ? 'warning' : 'success') as 'warning' | 'success',
            onClick: toggleStatus,
          },
        ]
      : []),
  ];

  return (
    <RequireAuth permission="admin:users:read">
      <DataTable<UserSummary>
        id="admin-users"
        title={t('adminTitle')}
        subtitle={t('adminSubtitle')}
        total={data.totalElements}
        columns={columns}
        rows={data.content}
        getRowKey={(user) => user.id}
        page={data.number}
        totalPages={data.totalPages}
        loading={loading}
        onPageChange={setPage}
        tabs={tabs}
        tabValue={role}
        onTabChange={(value) => {
          setRole(value);
          setPage(0);
        }}
        tabKey="tableRoleTabs"
        searchable
        keyword={keyword}
        onKeywordChange={(value) => {
          setKeyword(value);
          setPage(0);
        }}
        filters={filters}
        filterValues={{ status }}
        onFilterChange={(key, value) => {
          if (key === 'status') {
            setStatus(value);
            setPage(0);
          }
        }}
        sortOptions={sortOptions}
        sort={sort}
        onSortChange={(value) => {
          setSort(value as SortOption);
          setPage(0);
        }}
        rowActions={actionsForRow}
        successMessage={message}
        errorMessage={actionError ?? fetchError}
        headerExtra={
          <Badge variant="info" className="px-3 py-1">
            {t('tableResultCount').replace('{total}', String(data.totalElements))}
          </Badge>
        }
      />

      {/* Row action: Edit roles */}
      {editing && (
        <DataTableDialog
          title={t('tableRoleEditor')}
          icon={<ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />}
          onClose={() => setEditing(null)}
        >
          <div>
            <p className="font-medium">{editing.displayName}</p>
            <p className="text-xs text-muted-foreground">{editing.email}</p>
          </div>
          {!canEditRoles ? (
            <Alert variant="error">{t('noPermission')}</Alert>
          ) : (
            <>
              <div className="flex flex-wrap gap-3">
                {ROLES.map((r) => (
                  <label key={r} className="flex cursor-pointer items-center gap-1.5 text-sm">
                    <input
                      type="checkbox"
                      checked={editRoles.includes(r)}
                      onChange={(e) => {
                        setEditRoles((prev) =>
                          e.target.checked ? [...prev, r] : prev.filter((item) => item !== r),
                        );
                      }}
                      className="h-4 w-4 rounded border-input accent-primary"
                    />
                    {formatEnumLabel(lang, 'role', r)}
                  </label>
                ))}
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditing(null)}>
                  {t('cancel')}
                </Button>
                <Button disabled={editRoles.length === 0} onClick={() => void saveRoles()}>
                  {t('tableRoleSave')}
                </Button>
              </div>
            </>
          )}
        </DataTableDialog>
      )}

      {/* Row action: Details */}
      {details && (
        <DataTableDialog
          title={t('tableUserDetails')}
          icon={<UserRound className="h-4 w-4 text-primary" aria-hidden="true" />}
          onClose={() => setDetails(null)}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">{t('fullName')}</p>
              <p className="font-medium">{details.displayName}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="font-medium">{details.email}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t('tableStatus')}</p>
              <Badge variant={details.status === 'ACTIVE' ? 'success' : 'warning'}>
                {details.status === 'ACTIVE' ? t('statusActive') : t('statusSuspended')}
              </Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t('tableAccountType')}</p>
              <p>{formatEnumLabel(lang, 'accountType', details.accountType)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t('tablePhone')}</p>
              <p>{details.phone || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t('tableJobTitle')}</p>
              <p>{details.jobTitle || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t('tableOrganization')}</p>
              <p>{details.organization || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t('tableColCreated')}</p>
              <p>{formatDate(details.createdAt)}</p>
            </div>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{t('tableColRole')}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {details.roles.map((r) => (
                <Badge key={r} variant="teal" className="text-[10px]">{formatEnumLabel(lang, 'role', r)}</Badge>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{t('tablePermissions')}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {details.permissions.map((p) => (
                <Badge key={p} variant="info" className="text-[10px]">{formatPermissionLabel(lang, p)}</Badge>
              ))}
            </div>
          </div>
          {details.bio && (
            <div>
              <p className="text-xs text-muted-foreground">{t('tableBio')}</p>
              <p>{details.bio}</p>
            </div>
          )}
          <div className="flex justify-end">
            <Button variant="outline" onClick={() => setDetails(null)}>
              {t('tableClose')}
            </Button>
          </div>
        </DataTableDialog>
      )}
    </RequireAuth>
  );
}
