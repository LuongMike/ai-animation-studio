# Frontend Data Table Convention

`Quản lý người dùng` (`/admin/users`) is the canonical reference for every data-heavy screen in this project. All future list pages (moderation queue, projects, assets, marketplace, audit logs, etc.) must reuse the same `DataTable` component and interaction pattern instead of building bespoke tables.

## Canonical component

- `frontend/src/components/shared/data-table.tsx` exports `DataTable<T>`, `DataTableDialog`, and `DATA_TABLE_PAGE_SIZE = 10`.
- Reference page: `frontend/src/app/admin/users/page.tsx`.

## Mandatory UI structure

1. **Header**: `text-2xl font-bold tracking-tight` title + optional `text-sm text-muted-foreground` subtitle, plus an optional total-count `Badge` on the right; container `mx-auto h-full w-full max-w-none space-y-4 overflow-y-auto px-6 py-6`.
2. **Feedback banners**: `successMessage` / `errorMessage` rendered as `Alert variant="success|error"` immediately below the header using the shared `Alert` component.
3. **Toolbar / Filter Bar** inside the same `Card`:
   - Category tabs (`tabs`, `tabValue`, `onTabChange`) for role/type segmentation; any filter change resets `page` to `0`.
   - Debounced keyword search (`searchable`, 300 ms) wired to server-side `keyword`.
   - Status/type dropdown filters (`filters`) and sort dropdown (`sortOptions`).
4. **Data Table**: `<table className="w-full text-left text-sm">` inside `overflow-x-auto`, header `border-b border-border bg-surface-soft/60 text-xs font-semibold uppercase tracking-wider text-muted-foreground`, rows `divide-y divide-border` with `hover:bg-surface-soft/60`, right-aligned actions column.
5. **Pagination Controls** in the card footer: left summary uses `tableSummary` / page-specific equivalent, right `<< < [current / total pages selector] > >>` buttons; default and maximum page size is `DATA_TABLE_PAGE_SIZE` (10 rows). For datasets with many pages, a page selector (`1 / N`) replaces numbered buttons to keep the footer compact.
6. **Row Actions**: right-aligned action buttons in the last column (`Sửa`, `Chi tiết`, plus permission-gated status actions). Use `DataTableDialog` for row-level modal forms/details; gate every action by the signed-in user's permissions from `useAuthStore`. Never render raw role/status/audit enum codes—resolve them through `formatEnumLabel` / `formatPermissionLabel` in `frontend/src/config/i18n.ts`.

## Data flow contract

- Filtering, sorting and pagination are **server-driven**: pass `page`, `size = 10`, optional `keyword`, `status`, `role`, `sort` query parameters to a paged backend endpoint returning `content`, `totalElements`, `totalPages`, `number`, `size` (`PagedResponse<T>`).
- Do not fetch the full collection and slice in the browser; the 10-row limit exists to keep API payloads small and pagination accurate on large datasets.
- Derive `loading` from a request key (`settled.key !== requestKey`) instead of calling `setState` synchronously inside an effect (required by the `react-hooks/set-state-in-effect` lint rule).
- Localize all tab labels, column headers, placeholder text, sort options, row actions and summary copy in `frontend/src/config/i18n.ts` for `vi`, `en`, and `ja`.

## Checklist for a new data-heavy page

- [ ] Backend endpoint accepts `page`/`size` (max 100), `keyword`, relevant filters, and `sort`; returns `PagedResponse<T>`.
- [ ] Page uses `<DataTable<T>>` with `DATA_TABLE_PAGE_SIZE` and a `RequireAuth permission` gate.
- [ ] Search debounced 300 ms; every filter/sort change resets page to `0`.
- [ ] Row actions use `DataTableDialog` and respect RBAC permissions.
- [ ] All labels added to `i18n.ts` for all 3 languages.
- [ ] `npm run lint`, `npm run typecheck`, `npm run build` pass.
