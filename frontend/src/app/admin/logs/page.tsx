'use client';

import { useEffect, useState } from 'react';

import { useI18n } from '@/components/auth/i18n-provider';
import { formatEnumLabel } from '@/config/i18n';
import { RequireAuth } from '@/components/auth/require-auth';
import { DataTable, DataTableDialog, DATA_TABLE_PAGE_SIZE } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { apiClient } from '@/services/api-client';
import type { DataTableColumn, DataTableRowAction, DataTableSelectFilter, DataTableTab } from '@/components/shared/data-table';
import type { Language } from '@/stores/preferences-store';
import type { AuditLogEntry, PagedResponse } from '@/types/auth';

const ACTIONS = [
  'AUTH_LOGIN_SUCCESS',
  'AUTH_LOGIN_FAILURE',
  'AUTH_LOGOUT',
  'USER_ROLES_UPDATE',
  'USER_SUSPEND',
  'USER_REACTIVATE',
  'ROLE_PERMISSIONS_UPDATE',
  'USER_PERMISSIONS_UPDATE',
  'PERMISSION_CREATE',
  'PERMISSION_UPDATE',
  'PERMISSION_DELETE',
] as const;

const EMPTY_PAGE: PagedResponse<AuditLogEntry> = {
  content: [],
  totalElements: 0,
  totalPages: 0,
  number: 0,
  size: DATA_TABLE_PAGE_SIZE,
};

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString(undefined, {
    year: 'numeric', month: 'short', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

/** Platform audit log table built on the canonical DataTable standard. */
export default function AdminLogsPage() {
  const { t, language } = useI18n();
  const lang: Language = language;
  const [page, setPage] = useState(0);
  const [action, setAction] = useState('');
  const [outcome, setOutcome] = useState('');
  const [sort, setSort] = useState('occurredAt,desc');
  const [keyword, setKeyword] = useState('');
  const [details, setDetails] = useState<AuditLogEntry | null>(null);
  const requestKey = `${page}|${keyword}|${action}|${outcome}|${sort}`;

  const [settled, setSettled] = useState<{
    key: string;
    data: PagedResponse<AuditLogEntry>;
    error: string | null;
  }>({ key: '', data: EMPTY_PAGE, error: null });

  useEffect(() => {
    let cancelled = false;
    apiClient
      .listAuditLogs({
        page,
        size: DATA_TABLE_PAGE_SIZE,
        keyword: keyword || undefined,
        action: action || undefined,
        outcome: outcome || undefined,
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
  }, [requestKey, page, keyword, action, outcome, sort, t]);

  const loading = settled.key !== requestKey;
  const data = settled.data;
  const fetchError = settled.key === requestKey ? settled.error : null;

  const tabs: DataTableTab[] = [
    { value: '', label: t('logsAllActions') },
    ...ACTIONS.map((a) => ({ value: a, label: formatEnumLabel(lang, 'action', a) })),
  ];

  const filters: DataTableSelectFilter[] = [
    {
      key: 'outcome',
      label: t('tableStatus'),
      options: [
        { value: '', label: t('logsAllOutcomes') },
        { value: 'SUCCESS', label: t('logsOutcomeSuccess') },
        { value: 'FAILURE', label: t('logsOutcomeFailure') },
      ],
    },
  ];

  const columns: DataTableColumn<AuditLogEntry>[] = [
    {
      key: 'occurredAt',
      header: t('logsColTime'),
      render: (log) => (
        <span className="whitespace-nowrap text-xs text-muted-foreground">
          {formatTimestamp(log.occurredAt)}
        </span>
      ),
    },
    {
      key: 'actor',
      header: t('logsColActor'),
      render: (log) => (
        <span className="block max-w-[220px] truncate font-medium">
          {log.actorEmail || '-'}
        </span>
      ),
    },
    {
      key: 'action',
      header: t('logsColAction'),
      render: (log) => <span className="font-medium">{formatEnumLabel(lang, 'action', log.action)}</span>,
    },
    {
      key: 'resource',
      header: t('logsColResource'),
      render: (log) => (
        <div className="flex flex-wrap items-center gap-1">
          <Badge variant="outline" className="text-[10px]">{formatEnumLabel(lang, 'resourceType', log.resourceType)}</Badge>
          {log.resourceId && (
            <span className="max-w-[160px] truncate text-xs text-muted-foreground">
              {log.resourceId}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'outcome',
      header: t('logsColOutcome'),
      render: (log) => (
        <Badge variant={log.outcome === 'SUCCESS' ? 'success' : 'warning'}>
          {log.outcome === 'SUCCESS' ? t('logsOutcomeSuccess') : t('logsOutcomeFailure')}
        </Badge>
      ),
    },
  ];

  const rowActions: DataTableRowAction<AuditLogEntry>[] = [
    {
      label: t('tableDetails'),
      variant: 'ghost',
      onClick: (log) => setDetails(log),
    },
  ];

  return (
    <RequireAuth permission="admin:logs:read">
      <DataTable<AuditLogEntry>
        id="admin-logs"
        title={t('logsTitle')}
        subtitle={t('logsSubtitle')}
        total={data.totalElements}
        columns={columns}
        rows={data.content}
        getRowKey={(log) => log.id}
        page={data.number}
        totalPages={data.totalPages}
        loading={loading}
        onPageChange={setPage}
        tabs={tabs}
        tabValue={action}
        onTabChange={(value) => {
          setAction(value);
          setPage(0);
        }}
        tabKey="tableActionTabs"
        searchable
        searchPlaceholder={t('logsSearchPlaceholder')}
        keyword={keyword}
        onKeywordChange={(value) => {
          setKeyword(value);
          setPage(0);
        }}
        filters={filters}
        filterValues={{ outcome }}
        onFilterChange={(key, value) => {
          if (key === 'outcome') {
            setOutcome(value);
            setPage(0);
          }
        }}
        sortOptions={[
          { value: 'occurredAt,desc', label: t('logsSortNewest') },
          { value: 'occurredAt,asc', label: t('logsSortOldest') },
        ]}
        sort={sort}
        onSortChange={(value) => {
          setSort(value);
          setPage(0);
        }}
        rowActions={rowActions}
        errorMessage={fetchError}
        emptyMessage={t('logsNoResults')}
        headerExtra={
          <Badge variant="info" className="px-3 py-1">
            {t('logsResultCount').replace('{total}', String(data.totalElements))}
          </Badge>
        }
      />

      {details && (
        <DataTableDialog
          title={t('logsDetailsTitle')}
          onClose={() => setDetails(null)}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">{t('logsColTime')}</p>
              <p className="font-medium">{formatTimestamp(details.occurredAt)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t('logsColOutcome')}</p>
              <Badge variant={details.outcome === 'SUCCESS' ? 'success' : 'warning'}>
                {details.outcome === 'SUCCESS' ? t('logsOutcomeSuccess') : t('logsOutcomeFailure')}
              </Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t('logsColActor')}</p>
              <p className="font-medium">{details.actorEmail || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t('logsColAction')}</p>
              <p className="font-medium">{formatEnumLabel(lang, 'action', details.action)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t('logsColResource')}</p>
              <p>{details.resourceType}{details.resourceId ? ` / ${details.resourceId}` : ''}</p>
            </div>
          </div>
          {details.detail && (
            <div>
              <p className="text-xs text-muted-foreground">{t('logsColDetail')}</p>
              <p className="break-all font-mono text-xs">{details.detail}</p>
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
