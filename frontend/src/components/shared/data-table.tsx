'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search, X } from 'lucide-react';

import { useI18n } from '@/components/auth/i18n-provider';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';

/** Canonical page size shared by every data-heavy page. */
export const DATA_TABLE_PAGE_SIZE = 10;

export interface DataTableTab {
  value: string;
  label: string;
  count?: number;
}

export interface DataTableSelectFilter {
  key: string;
  label: string;
  options: { value: string; label: string }[];
  className?: string;
}

export interface DataTableColumn<T> {
  key: string;
  header: string;
  /** Cell renderer; return a ReactNode or a string. */
  render: (row: T) => ReactNode;
  align?: 'left' | 'right';
  className?: string;
}

export interface DataTableRowAction<T> {
  label: string;
  icon?: ReactNode;
  variant?: 'default' | 'outline' | 'ghost' | 'teal' | 'success' | 'warning' | 'destructive';
  onClick: (row: T) => void | Promise<void>;
  /** Hide the action for specific rows. */
  hidden?: (row: T) => boolean;
}

export interface DataTableProps<T> {
  /** Stable identifier used for React keys and ARIA labels. */
  id: string;
  title: string;
  subtitle?: string;
  /** Resolved by the page from server data (e.g. totalElements). */
  total?: number;
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  page: number;
  totalPages: number;
  loading: boolean;
  onPageChange: (page: number) => void;
  /** Server-side tab filter (e.g. role tabs). */
  tabs?: DataTableTab[];
  tabValue?: string;
  onTabChange?: (value: string) => void;
  tabKey?: 'tableRoleTabs' | 'tableActionTabs';
  /** Debounced server-side keyword search. */
  searchable?: boolean;
  searchPlaceholder?: string;
  keyword?: string;
  onKeywordChange?: (keyword: string) => void;
  /** Server-side dropdown filters (e.g. status) and sort. */
  filters?: DataTableSelectFilter[];
  filterValues?: Record<string, string>;
  onFilterChange?: (key: string, value: string) => void;
  sortOptions?: { value: string; label: string }[];
  sort?: string;
  onSortChange?: (value: string) => void;
  /** Row-level action buttons rendered in the final column (Edit, Details, ...). */
  rowActions?: DataTableRowAction<T>[] | ((row: T) => DataTableRowAction<T>[]);
  /** Page-level success/error banners. */
  successMessage?: string | null;
  errorMessage?: string | null;
  /** Optional summary node placed next to the page title (e.g. total count badge). */
  headerExtra?: ReactNode;
  emptyMessage?: string;
}

function DefaultEmptyState() {
  const { t } = useI18n();
  return <>{t('tableNoResults')}</>;
}

/**
 * Canonical paginated data table used as the UI standard for all data-heavy pages.
 * Reference implementation: `/admin/users` (Quản lý người dùng).
 * Filtering, sorting and pagination are always server-driven with 10 rows per page.
 */
export function DataTable<T>({
  id,
  title,
  subtitle,
  total,
  columns,
  rows,
  getRowKey,
  page,
  totalPages,
  loading,
  onPageChange,
  tabs,
  tabValue,
  onTabChange,
  tabKey,
  searchable = false,
  searchPlaceholder,
  keyword = '',
  onKeywordChange,
  filters = [],
  filterValues = {},
  onFilterChange,
  sortOptions,
  sort,
  onSortChange,
  rowActions = [],
  successMessage,
  errorMessage,
  headerExtra,
  emptyMessage,
}: DataTableProps<T>) {
  const { t, tp } = useI18n();
  const [keywordInput, setKeywordInput] = useState(keyword);

  // Debounce search; only emit when the trimmed input differs from the applied keyword.
  useEffect(() => {
    if (!onKeywordChange || keywordInput.trim() === keyword) return;
    const timer = window.setTimeout(() => onKeywordChange(keywordInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [keywordInput, keyword, onKeywordChange]);

  const safeTotalPages = Math.max(1, totalPages);
  const pageNumbers = Array.from({ length: safeTotalPages }, (_, index) => index);
  const resolvedActions = (row: T): DataTableRowAction<T>[] =>
    typeof rowActions === 'function' ? rowActions(row) : rowActions;
  const hasRowActions = typeof rowActions === 'function' ? rows.some((r) => resolvedActions(r).length > 0) : rowActions.length > 0;
  const colSpan = columns.length + (hasRowActions ? 1 : 0);

  return (
    <div className="mx-auto h-full w-full max-w-none space-y-4 overflow-y-auto px-6 py-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {headerExtra}
      </div>

      {successMessage && (
        <Alert variant="success" className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {successMessage}
        </Alert>
      )}
      {errorMessage && (
        <Alert variant="error" className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {errorMessage}
        </Alert>
      )}

      <Card variant="default">
        {/* Toolbar / Filter Bar */}
        {(tabs || searchable || filters.length > 0 || sortOptions) && (
          <div className="space-y-3 border-b border-border p-4">
            {tabs && tabs.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-medium text-muted-foreground">
                  {t(tabKey ?? 'tableRoleTabs')}:
                </span>
                {tabs.map((tab) => (
                  <Button
                    key={tab.value}
                    size="sm"
                    variant={(tabValue ?? '') === tab.value ? 'default' : 'outline'}
                    className="h-8 px-3 text-xs"
                    onClick={() => onTabChange?.(tab.value)}
                  >
                    {tab.label}
                    {tab.count !== undefined && (
                      <span className="ml-1 opacity-70">{tab.count}</span>
                    )}
                  </Button>
                ))}
              </div>
            )}

            {(searchable || filters.length > 0 || sortOptions) && (
              <div className="flex flex-wrap items-center gap-3">
                {searchable && (
                  <div className="relative min-w-[220px] flex-1">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id={`${id}-search`}
                      aria-label={searchPlaceholder ?? t('tableSearchPlaceholder')}
                      placeholder={searchPlaceholder ?? t('tableSearchPlaceholder')}
                      value={keywordInput}
                      onChange={(e) => setKeywordInput(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                )}
                {filters.map((filter) => (
                  <div key={filter.key} className={cn('w-40', filter.className)}>
                    <Label htmlFor={`${id}-${filter.key}`} className="sr-only">
                      {filter.label}
                    </Label>
                    <Select
                      id={`${id}-${filter.key}`}
                      aria-label={filter.label}
                      value={filterValues[filter.key] ?? ''}
                      onChange={(e) => onFilterChange?.(filter.key, e.target.value)}
                    >
                      {filter.options.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                ))}
                {sortOptions && (
                  <div className="w-44">
                    <Label htmlFor={`${id}-sort`} className="sr-only">
                      {t('tableSort')}
                    </Label>
                    <Select
                      id={`${id}-sort`}
                      aria-label={t('tableSort')}
                      value={sort ?? ''}
                      onChange={(e) => onSortChange?.(e.target.value)}
                    >
                      {sortOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-soft/60 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    className={cn(
                      'px-4 py-3',
                      column.align === 'right' && 'text-right',
                      column.className,
                    )}
                  >
                    {column.header}
                  </th>
                ))}
                {hasRowActions && (
                  <th className="px-4 py-3 text-right">{t('tableColActions')}</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={colSpan} className="px-4 py-10 text-center text-muted-foreground">
                    {t('loading')}
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={colSpan} className="px-4 py-10 text-center text-muted-foreground">
                    {emptyMessage ?? <DefaultEmptyState />}
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={getRowKey(row)} className="transition-colors hover:bg-surface-soft/60">
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={cn(
                          'px-4 py-3',
                          column.align === 'right' && 'text-right',
                          column.className,
                        )}
                      >
                        {column.render(row)}
                      </td>
                    ))}
                    {hasRowActions && (
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {resolvedActions(row)
                            .filter((action) => !action.hidden?.(row))
                            .map((action) => (
                              <Button
                                key={action.label}
                                size="sm"
                                variant={action.variant ?? 'outline'}
                                className="h-8 px-2.5 text-xs"
                                onClick={() => void action.onClick(row)}
                              >
                                {action.icon}
                                {action.label}
                              </Button>
                            ))}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
          <p className="text-xs text-muted-foreground">
            {tp('tableSummary', {
              page: page + 1,
              totalPages: safeTotalPages,
              total: total ?? rows.length,
            })}
          </p>
          <div className="flex items-center gap-1">
            <Button
              size="icon"
              variant="outline"
              className="h-8 w-8"
              aria-label={t('tableFirstPage')}
              disabled={page === 0}
              onClick={() => onPageChange(0)}
            >
              <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              size="icon"
              variant="outline"
              className="h-8 w-8"
              aria-label={t('tablePrevPage')}
              disabled={page === 0}
              onClick={() => onPageChange(Math.max(0, page - 1))}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Select
              aria-label={t('tableSort')}
              value={String(page)}
              onChange={(e) => onPageChange(Number(e.target.value))}
              className="h-8 w-20"
            >
              {pageNumbers.map((p) => (
                <option key={p} value={p}>
                  {p + 1} / {safeTotalPages}
                </option>
              ))}
            </Select>
            <Button
              size="icon"
              variant="outline"
              className="h-8 w-8"
              aria-label={t('tableNextPage')}
              disabled={page >= safeTotalPages - 1 || rows.length === 0}
              onClick={() => onPageChange(Math.min(safeTotalPages - 1, page + 1))}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              size="icon"
              variant="outline"
              className="h-8 w-8"
              aria-label={t('tableLastPage')}
              disabled={page >= safeTotalPages - 1 || rows.length === 0}
              onClick={() => onPageChange(Math.max(0, safeTotalPages - 1))}
            >
              <ChevronsRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

/** Shared modal dialog shell used by row actions (Edit, Details) across data tables. */
export function DataTableDialog({
  title,
  icon,
  onClose,
  children,
}: {
  title: string;
  icon?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <Card variant="elevated" className="max-h-[85vh] w-full max-w-lg overflow-y-auto">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            {icon}
            {title}
          </h2>
          <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={title} onClick={onClose}>
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
        <div className="space-y-4 p-5 pt-4 text-sm">{children}</div>
      </Card>
    </div>
  );
}
