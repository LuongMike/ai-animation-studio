'use client';

import { useEffect, useState } from 'react';
import { Eye, Pencil, Plus, Trash2, Upload } from 'lucide-react';

import { useI18n } from '@/components/auth/i18n-provider';
import { RequireAuth } from '@/components/auth/require-auth';
import { DataTable, DataTableDialog, DATA_TABLE_PAGE_SIZE } from '@/components/shared/data-table';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AuthenticatedMedia } from '@/features/media';
import { apiClient } from '@/services/api-client';
import type { DataTableColumn, DataTableRowAction } from '@/components/shared/data-table';
import type { AspectRatioOption, AssetProfile, PagedResponse, ProjectAssetRef, ProjectProfile } from '@/types/auth';
import type { ProjectFormErrors, ProjectFormState } from '@/types/project';

const EMPTY_PAGE: PagedResponse<ProjectProfile> = {
  content: [],
  totalElements: 0,
  totalPages: 0,
  number: 0,
  size: DATA_TABLE_PAGE_SIZE,
};

const MIN_DURATION_SECONDS = 15;
const MAX_DURATION_SECONDS = 300;
const MAX_DESCRIPTION_LENGTH = 4000;
const MAX_ASSETS = 20;

const FALLBACK_RATIOS: AspectRatioOption[] = [
  { code: '16:9', label: '16:9' },
  { code: '9:16', label: '9:16' },
  { code: '1:1', label: '1:1' },
  { code: '4:5', label: '4:5' },
  { code: '21:9', label: '21:9' },
];

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return minutes > 0 ? `${minutes}m ${rest}s` : `${rest}s`;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function defaultForm(): ProjectFormState {
  return { title: '', storyDescription: '', durationSeconds: MIN_DURATION_SECONDS, aspectRatio: '16:9', assetIds: [] };
}

export default function ProjectsPage() {
  const { t, tp } = useI18n();
  const [page, setPage] = useState(0);
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [settled, setSettled] = useState<{ key: string; data: PagedResponse<ProjectProfile>; error: string | null }>({
    key: '', data: EMPTY_PAGE, error: null,
  });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [ratios, setRatios] = useState<AspectRatioOption[]>([]);
  const [assets, setAssets] = useState<AssetProfile[]>([]);
  const [form, setForm] = useState<ProjectFormState | null>(null);
  const [formErrors, setFormErrors] = useState<ProjectFormErrors>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<ProjectProfile | null>(null);

  const requestKey = `${page}|${keyword}|${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    Promise.all([apiClient.listProjectAspectRatios(), apiClient.listAssets({ page: 0, size: 50 })])
      .then(([ratioList, assetPage]) => {
        if (!cancelled) {
          setRatios(ratioList);
          setAssets(assetPage.content);
        }
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiClient.listProjects({ page, size: DATA_TABLE_PAGE_SIZE, keyword: keyword || undefined })
      .then((result) => {
        if (!cancelled) {
          setSettled({ key: requestKey, data: result, error: null });
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setSettled({ key: requestKey, data: EMPTY_PAGE, error: err instanceof Error ? err.message : t('error') });
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, [requestKey, page, keyword, t]);

  const reload = () => {
    setLoading(true);
    setActionError(null);
    setReloadToken((token) => token + 1);
  };

  const onSearchChange = (value: string) => {
    setKeywordInput(value);
    setPage(0);
    const trimmed = value.trim();
    window.setTimeout(() => {
      setKeyword((current) => (current === trimmed ? current : trimmed));
    }, 300);
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(defaultForm());
    setFormErrors({});
    setActionError(null);
    setMessage(null);
  };

  const openEdit = async (row: ProjectProfile) => {
    setEditingId(row.id);
    setForm({
      title: row.title,
      storyDescription: row.storyDescription,
      durationSeconds: row.durationSeconds,
      aspectRatio: row.aspectRatio,
      assetIds: row.assets.map((asset) => asset.id),
    });
    setFormErrors({});
    setActionError(null);
    setMessage(null);
  };

  const closeDialog = () => {
    setForm(null);
    setFormErrors({});
    setActionError(null);
  };

  const validateForm = (state: ProjectFormState): ProjectFormErrors => {
    const errors: ProjectFormErrors = {};
    const title = state.title.trim();
    const description = state.storyDescription.trim();
    if (!title) errors.title = t('projectTitleRequired');
    else if (title.length > 150) errors.title = t('projectTitleTooLong');
    if (!description) errors.storyDescription = t('projectDescriptionRequired');
    else if (description.length > MAX_DESCRIPTION_LENGTH) errors.storyDescription = t('projectDescriptionTooLong');
    if (!Number.isInteger(state.durationSeconds)
      || state.durationSeconds < MIN_DURATION_SECONDS
      || state.durationSeconds > MAX_DURATION_SECONDS) {
      errors.durationSeconds = tp('projectDurationRange', { min: MIN_DURATION_SECONDS, max: MAX_DURATION_SECONDS });
    }
    const validRatios = ratios.length > 0 ? ratios : FALLBACK_RATIOS;
    if (!validRatios.some((option) => option.code === state.aspectRatio)) {
      errors.aspectRatio = t('projectAspectRequired');
    }
    if (state.assetIds.length === 0) errors.assetIds = t('projectAssetsRequired');
    else if (state.assetIds.length > MAX_ASSETS) errors.assetIds = tp('projectAssetsMax', { max: MAX_ASSETS });
    return errors;
  };

  const toggleAsset = (id: string) => {
    if (!form) return;
    const selected = form.assetIds.includes(id);
    if (!selected && form.assetIds.length >= MAX_ASSETS) {
      setFormErrors((prev) => ({ ...prev, assetIds: tp('projectAssetsMax', { max: MAX_ASSETS }) }));
      return;
    }
    const nextIds = selected ? form.assetIds.filter((item) => item !== id) : [...form.assetIds, id];
    setForm({ ...form, assetIds: nextIds });
    setFormErrors((prev) => ({ ...prev, assetIds: nextIds.length === 0 ? t('projectAssetsRequired') : undefined }));
  };

  const saveForm = async () => {
    if (!form) return;
    const errors = validateForm(form);
    setFormErrors(errors);
    setActionError(null);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        storyDescription: form.storyDescription.trim(),
        durationSeconds: form.durationSeconds,
        aspectRatio: form.aspectRatio,
        assetIds: form.assetIds,
      };
      if (editingId) {
        await apiClient.updateProject(editingId, payload);
      } else {
        await apiClient.createProject(payload);
      }
      setForm(null);
      setFormErrors({});
      setMessage(t('projectSaved'));
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t('error'));
    } finally {
      setSaving(false);
    }
  };

  const deleteRow = async (row: ProjectProfile) => {
    if (!window.confirm(tp('projectConfirmDelete', { title: row.title }))) return;
    try {
      await apiClient.deleteProject(row.id);
      setMessage(t('projectDeleted'));
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t('error'));
    }
  };

  const ratioLabel = (code: string) =>
    (ratios.length > 0 ? ratios : FALLBACK_RATIOS).find((item) => item.code === code)?.label ?? code;

  const columns: DataTableColumn<ProjectProfile>[] = [
    { key: 'title', header: t('projectColTitle'), render: (row) => <span className="font-medium">{row.title}</span> },
    {
      key: 'specs',
      header: t('projectColSpecs'),
      render: (row) => `${formatDuration(row.durationSeconds)} · ${row.aspectRatio}`,
    },
    { key: 'status', header: t('projectColStatus'), render: (row) => row.status },
    { key: 'assets', header: t('projectColAssets'), render: (row) => row.assets.length },
    { key: 'created', header: t('projectColCreated'), render: (row) => formatDate(row.createdAt) },
  ];

  const rowActions: DataTableRowAction<ProjectProfile>[] = [
    { label: t('projectDetails'), icon: <Eye className="h-3.5 w-3.5" />, variant: 'ghost', onClick: (row) => { setPreview(row); setActionError(null); } },
    { label: t('tableEdit'), icon: <Pencil className="h-3.5 w-3.5" />, variant: 'outline', onClick: (row) => void openEdit(row) },
    { label: t('projectDelete'), icon: <Trash2 className="h-3.5 w-3.5" />, variant: 'destructive', onClick: deleteRow },
  ];

  return (
    <RequireAuth permission="project:read">
      <div className="mx-auto h-full w-full max-w-none space-y-5 overflow-y-auto px-6 py-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight">{t('projectTitle')}</h1>
            <p className="text-sm text-muted-foreground">{t('projectSubtitle')}</p>
          </div>
          <Button type="button" onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" />
            {t('projectAdd')}
          </Button>
        </div>

        <DataTable<ProjectProfile>
          id="projects"
          title={t('projectTitle')}
          subtitle={t('projectSubtitle')}
          columns={columns}
          rows={settled.data.content}
          getRowKey={(row) => row.id}
          page={settled.data.number}
          totalPages={settled.data.totalPages}
          total={settled.data.totalElements}
          loading={loading}
          onPageChange={setPage}
          searchable
          searchPlaceholder={t('projectSearchPlaceholder')}
          keyword={keywordInput}
          onKeywordChange={onSearchChange}
          rowActions={rowActions}
          successMessage={message}
          errorMessage={actionError ?? settled.error}
          emptyMessage={t('projectEmpty')}
        />

        {form && (
          <DataTableDialog title={editingId ? t('projectEdit') : t('projectAdd')} onClose={closeDialog}>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="project-title">{t('projectColTitle')} *</Label>
                <Input
                  id="project-title"
                  value={form.title}
                  maxLength={150}
                  aria-invalid={Boolean(formErrors.title)}
                  onChange={(e) => {
                    setForm({ ...form, title: e.target.value });
                    setFormErrors((prev) => ({ ...prev, title: undefined }));
                  }}
                />
                {formErrors.title && <p className="text-xs text-destructive">{formErrors.title}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="project-description">{t('projectStoryDescription')} *</Label>
                <Textarea
                  id="project-description"
                  value={form.storyDescription}
                  maxLength={MAX_DESCRIPTION_LENGTH}
                  rows={4}
                  aria-invalid={Boolean(formErrors.storyDescription)}
                  onChange={(e) => {
                    setForm({ ...form, storyDescription: e.target.value });
                    setFormErrors((prev) => ({ ...prev, storyDescription: undefined }));
                  }}
                />
                {formErrors.storyDescription && <p className="text-xs text-destructive">{formErrors.storyDescription}</p>}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="project-duration">{t('projectDuration')} *</Label>
                  <Input
                    id="project-duration"
                    type="number"
                    min={MIN_DURATION_SECONDS}
                    max={MAX_DURATION_SECONDS}
                    value={form.durationSeconds}
                    aria-invalid={Boolean(formErrors.durationSeconds)}
                    onChange={(e) => {
                      setForm({ ...form, durationSeconds: Number(e.target.value) });
                      setFormErrors((prev) => ({ ...prev, durationSeconds: undefined }));
                    }}
                  />
                  <p className="text-xs text-muted-foreground">
                    {tp('projectDurationHint', { min: MIN_DURATION_SECONDS, max: MAX_DURATION_SECONDS })}
                  </p>
                  {formErrors.durationSeconds && <p className="text-xs text-destructive">{formErrors.durationSeconds}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="project-aspect">{t('projectAspect')} *</Label>
                  <Select
                    id="project-aspect"
                    value={form.aspectRatio}
                    aria-invalid={Boolean(formErrors.aspectRatio)}
                    onChange={(e) => {
                      setForm({ ...form, aspectRatio: e.target.value });
                      setFormErrors((prev) => ({ ...prev, aspectRatio: undefined }));
                    }}
                  >
                    {(ratios.length > 0 ? ratios : FALLBACK_RATIOS).map((option) => (
                      <option key={option.code} value={option.code}>{option.label}</option>
                    ))}
                  </Select>
                  {formErrors.aspectRatio && <p className="text-xs text-destructive">{formErrors.aspectRatio}</p>}
                </div>
              </div>
              <div className="space-y-2">
                <Label>{t('projectPickAssets')} * ({tp('projectSelectedCount', { count: form.assetIds.length, max: MAX_ASSETS })})</Label>
                {assets.length === 0 ? (
                  <div className="flex items-center gap-2 rounded border border-border bg-surface-soft p-3 text-xs text-muted-foreground">
                    <Upload className="h-4 w-4" />
                    {t('projectNoAssets')}
                  </div>
                ) : (
                  <div className="max-h-56 space-y-1.5 overflow-y-auto rounded border border-border p-2">
                    {assets.map((asset) => {
                      const checked = form.assetIds.includes(asset.id);
                      return (
                        <label
                          key={asset.id}
                          className={`flex cursor-pointer items-center gap-3 rounded p-1.5 text-xs ${checked ? 'bg-surface-soft' : ''}`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAsset(asset.id)}
                            className="h-4 w-4 accent-primary"
                          />
                          <AuthenticatedMedia
                            previewUrl={asset.previewUrl}
                            assetType={asset.assetType}
                            name={asset.name}
                            variant="thumb"
                          />
                          <span className="min-w-0 flex-1 truncate font-medium">{asset.name}</span>
                          <span className="text-muted-foreground">{asset.category}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
                {formErrors.assetIds && <p className="text-xs text-destructive">{formErrors.assetIds}</p>}
              </div>
              {actionError && <Alert variant="error">{actionError}</Alert>}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={closeDialog}>{t('cancel')}</Button>
                <Button type="button" disabled={saving} onClick={saveForm}>
                  {saving ? t('projectSaving') : t('tableSave')}
                </Button>
              </div>
            </div>
          </DataTableDialog>
        )}

        {preview && (
          <DataTableDialog title={t('projectDetails')} onClose={() => setPreview(null)}>
            <div className="space-y-3">
              <div>
                <p className="font-medium">{preview.title}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDuration(preview.durationSeconds)} · {ratioLabel(preview.aspectRatio)} · {preview.status}
                </p>
              </div>
              <p className="whitespace-pre-wrap text-sm">{preview.storyDescription}</p>
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t('projectAttachedAssets')} ({preview.assets.length})
                </p>
                <div className="space-y-2">
                  {preview.assets.map((asset: ProjectAssetRef) => (
                    <div key={asset.id} className="flex items-center gap-3 rounded border border-border p-2">
                      <AuthenticatedMedia
                        previewUrl={asset.previewUrl}
                        assetType={asset.assetType}
                        name={asset.name}
                        variant="thumb"
                      />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{asset.name}</span>
                      <span className="text-xs text-muted-foreground">{asset.assetType}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="button" variant="outline" onClick={() => setPreview(null)}>{t('tableClose')}</Button>
              </div>
            </div>
          </DataTableDialog>
        )}
      </div>
    </RequireAuth>
  );
}
