'use client';

import { useCallback, useEffect, useState } from 'react';
import { Eye, Pencil, Trash2, Upload } from 'lucide-react';

import { useI18n } from '@/components/auth/i18n-provider';
import { RequireAuth } from '@/components/auth/require-auth';
import { DataTable, DataTableDialog, DATA_TABLE_PAGE_SIZE } from '@/components/shared/data-table';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { apiClient } from '@/services/api-client';
import type { DataTableColumn, DataTableRowAction, DataTableSelectFilter } from '@/components/shared/data-table';
import type { AssetCategory, AssetProfile, PagedResponse } from '@/types/auth';

const EMPTY_PAGE: PagedResponse<AssetProfile> = {
  content: [],
  totalElements: 0,
  totalPages: 0,
  number: 0,
  size: DATA_TABLE_PAGE_SIZE,
};

const MAX_FILE_BYTES = 10 * 1024 * 1024;

interface MediaRule {
  accept: string;
  formats: string;
  mimePrefixes: string[];
  extensions: string[];
}

const IMAGE_RULE: MediaRule = {
  accept: '.png,.jpg,.jpeg,.webp,.gif',
  formats: 'PNG, JPG, JPEG, WEBP, GIF',
  mimePrefixes: ['image/'],
  extensions: ['.png', '.jpg', '.jpeg', '.webp', '.gif'],
};

const AUDIO_RULE: MediaRule = {
  accept: '.mp3,.wav,.ogg,.webm',
  formats: 'MP3, WAV, OGG, WEBM',
  mimePrefixes: ['audio/'],
  extensions: ['.mp3', '.wav', '.ogg', '.webm'],
};

const CATEGORY_RULES: Record<string, MediaRule | undefined> = {
  CHARACTER: IMAGE_RULE,
  BACKGROUND: IMAGE_RULE,
  PROP: IMAGE_RULE,
  AUDIO: AUDIO_RULE,
  OTHER: {
    accept: [...IMAGE_RULE.accept.split(','), ...AUDIO_RULE.accept.split(',')].join(','),
    formats: `${IMAGE_RULE.formats} / ${AUDIO_RULE.formats}`,
    mimePrefixes: [...IMAGE_RULE.mimePrefixes, ...AUDIO_RULE.mimePrefixes],
    extensions: [...IMAGE_RULE.extensions, ...AUDIO_RULE.extensions],
  },
};

const FALLBACK_CATEGORIES: AssetCategory[] = [
  { code: 'CHARACTER', label: 'CHARACTER' },
  { code: 'BACKGROUND', label: 'BACKGROUND' },
  { code: 'PROP', label: 'PROP' },
  { code: 'AUDIO', label: 'AUDIO' },
  { code: 'OTHER', label: 'OTHER' },
];

interface FormState {
  name: string;
  category: string;
  file: File | null;
}

interface FormErrors {
  name?: string;
  category?: string;
  file?: string;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function ruleFor(category: string): MediaRule {
  return CATEGORY_RULES[category]!;
}

function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot < 0 ? '' : fileName.slice(dot).toLowerCase();
}

function matchesRule(file: File, rule: MediaRule): boolean {
  const mime = (file.type ?? '').toLowerCase();
  const ext = extensionOf(file.name);
  const extAllowed = rule.extensions.includes(ext);
  // Browsers may report application/octet-stream or an empty type; fall back to extension.
  if (!mime || mime === 'application/octet-stream') return extAllowed;
  return rule.mimePrefixes.some((prefix) => mime.startsWith(prefix)) && extAllowed;
}

/** Loads protected media via authenticated fetch and renders it with an object URL. */
function AuthenticatedMedia({
  asset,
  variant,
  onOpen,
}: {
  asset: AssetProfile;
  variant: 'thumb' | 'full';
  onOpen?: () => void;
}) {
  const { t } = useI18n();
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    apiClient.fetchAssetContent(asset.previewUrl)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setMediaUrl(objectUrl);
        setError(false);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [asset.previewUrl, attempt]);

  const isImage = asset.assetType === 'IMAGE';

  if (error) {
    return variant === 'thumb' ? (
      <Button type="button" size="sm" variant="ghost" className="h-8 px-2 text-xs text-destructive"
        onClick={() => setAttempt((value) => value + 1)}>
        {t('assetPreviewUnavailable')}
      </Button>
    ) : (
      <div className="space-y-2 rounded border border-border p-6 text-center text-sm text-destructive">
        <p>{t('assetPreviewUnavailable')}</p>
        <Button type="button" variant="outline" onClick={() => setAttempt((value) => value + 1)}>
          {t('assetPreviewLoading')}
        </Button>
      </div>
    );
  }

  if (!mediaUrl) {
    return variant === 'thumb' ? (
      <div className="flex h-10 w-10 items-center justify-center rounded border border-border bg-surface-soft text-xs text-muted-foreground">
        …
      </div>
    ) : (
      <div className="flex h-48 items-center justify-center rounded border border-border bg-surface-soft text-sm text-muted-foreground">
        {t('assetPreviewLoading')}
      </div>
    );
  }

  if (isImage) {
    return variant === 'thumb' ? (
      <button type="button" onClick={onOpen} className="inline-block rounded border border-border" aria-label={asset.name}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl} alt={asset.name} className="h-10 w-10 rounded object-cover" />
      </button>
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={mediaUrl} alt={asset.name} className="max-h-72 w-full rounded border border-border object-contain" />
    );
  }

  return <audio controls preload="metadata" src={mediaUrl} className={variant === 'thumb' ? 'h-8 w-40' : 'w-full'} />;
}

export default function AssetsPage() {
  const { t, tp } = useI18n();
  const [page, setPage] = useState(0);
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('ALL');
  const [categories, setCategories] = useState<AssetCategory[]>([]);
  const [settled, setSettled] = useState<{ key: string; data: PagedResponse<AssetProfile>; error: string | null }>({
    key: '', data: EMPTY_PAGE, error: null,
  });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [form, setForm] = useState<FormState | null>(null);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<AssetProfile | null>(null);

  const requestKey = `${page}|${keyword}|${category}|${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    apiClient.listAssetCategories()
      .then((list) => { if (!cancelled) setCategories(list); })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiClient.listAssets({ page, size: DATA_TABLE_PAGE_SIZE, keyword: keyword || undefined, category })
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
  }, [requestKey, page, keyword, category, t]);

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
    setForm({ name: '', category: 'CHARACTER', file: null });
    setFormErrors({});
    setActionError(null);
    setMessage(null);
  };

  const openEdit = (row: AssetProfile) => {
    setEditingId(row.id);
    setForm({ name: row.name, category: row.category, file: null });
    setFormErrors({});
    setActionError(null);
    setMessage(null);
  };

  const closeDialog = () => {
    setForm(null);
    setFormErrors({});
    setActionError(null);
  };

  const validateFile = useCallback((file: File | null, formCategory: string): string | undefined => {
    if (!file) return t('assetFileRequired');
    const rule = ruleFor(formCategory);
    if (file.size === 0) return t('assetFileRequired');
    if (file.size > MAX_FILE_BYTES) return t('assetFileTooLarge');
    if (!matchesRule(file, rule)) {
      return tp('assetFileTypeMismatch', { category: formCategory, formats: rule.formats });
    }
    return undefined;
  }, [t, tp]);

  const saveForm = async () => {
    if (!form) return;
    const errors: FormErrors = {};
    const trimmedName = form.name.trim();

    if (!trimmedName) errors.name = t('assetNameRequired');
    else if (trimmedName.length > 150) errors.name = t('assetNameRequired');
    if (!form.category || !CATEGORY_RULES[form.category]) errors.category = t('assetCategoryRequired');
    if (!editingId) errors.file = validateFile(form.file, form.category);

    setFormErrors(errors);
    setActionError(null);
    if (Object.keys(errors).length > 0) return;

    setUploading(true);
    try {
      if (editingId) {
        await apiClient.updateAsset(editingId, { name: trimmedName, category: form.category });
      } else if (form.file) {
        await apiClient.uploadAsset({ name: trimmedName, category: form.category, file: form.file });
      }
      setForm(null);
      setFormErrors({});
      setMessage(t('assetSaved'));
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t('error'));
    } finally {
      setUploading(false);
    }
  };

  const deleteRow = async (row: AssetProfile) => {
    if (!window.confirm(t('assetConfirmDelete'))) return;
    try {
      await apiClient.deleteAsset(row.id);
      setMessage(t('assetDeleted'));
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t('error'));
    }
  };

  const categoryLabel = (code: string) =>
    categories.find((item) => item.code === code)?.label ?? code;

  const filters: DataTableSelectFilter[] = [
    {
      key: 'category',
      label: t('assetFilterCategory'),
      options: [
        { value: 'ALL', label: t('assetAllCategories') },
        ...categories.map((c) => ({ value: c.code, label: c.label })),
      ],
    },
  ];

  const columns: DataTableColumn<AssetProfile>[] = [
    { key: 'name', header: t('assetColName'), render: (row) => <span className="font-medium">{row.name}</span> },
    {
      key: 'type',
      header: t('assetColType'),
      render: (row) => row.assetType === 'IMAGE' ? t('assetTypeImage') : t('assetTypeAudio'),
    },
    { key: 'category', header: t('assetColCategory'), render: (row) => categoryLabel(row.category) },
    { key: 'size', header: t('assetColSize'), render: (row) => formatSize(row.sizeBytes) },
    {
      key: 'preview',
      header: t('assetColPreview'),
      render: (row) => (
        <AuthenticatedMedia asset={row} variant="thumb" onOpen={() => { setPreview(row); setActionError(null); }} />
      ),
    },
    { key: 'created', header: t('assetColCreated'), render: (row) => formatDate(row.createdAt) },
  ];

  const rowActions: DataTableRowAction<AssetProfile>[] = [
    { label: t('assetPreviewTitle'), icon: <Eye className="h-3.5 w-3.5" />, variant: 'ghost', onClick: (row) => { setPreview(row); setActionError(null); } },
    { label: t('tableEdit'), icon: <Pencil className="h-3.5 w-3.5" />, variant: 'outline', onClick: openEdit },
    { label: t('assetDelete'), icon: <Trash2 className="h-3.5 w-3.5" />, variant: 'destructive', onClick: deleteRow },
  ];

  const formRule = form ? ruleFor(form.category) : IMAGE_RULE;

  return (
    <RequireAuth permission="asset:read">
      <div className="mx-auto h-full w-full max-w-none space-y-5 overflow-y-auto px-6 py-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight">{t('assetTitle')}</h1>
            <p className="text-sm text-muted-foreground">{t('assetSubtitle')}</p>
          </div>
          <Button type="button" onClick={openCreate} className="gap-2">
            <Upload className="h-4 w-4" />
            {t('assetAdd')}
          </Button>
        </div>

        <DataTable<AssetProfile>
          id="assets"
          title={t('assetTitle')}
          subtitle={t('assetSubtitle')}
          columns={columns}
          rows={settled.data.content}
          getRowKey={(row) => row.id}
          page={settled.data.number}
          totalPages={settled.data.totalPages}
          total={settled.data.totalElements}
          loading={loading}
          onPageChange={setPage}
          searchable
          searchPlaceholder={t('assetSearchPlaceholder')}
          keyword={keywordInput}
          onKeywordChange={onSearchChange}
          filters={filters}
          filterValues={{ category }}
          onFilterChange={(_, value) => { setCategory(value); setPage(0); }}
          rowActions={rowActions}
          successMessage={message}
          errorMessage={actionError ?? settled.error}
          emptyMessage={t('assetEmpty')}
        />

        {form && (
          <DataTableDialog title={editingId ? t('assetEdit') : t('assetAdd')} onClose={closeDialog}>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="asset-name">{t('assetColName')} *</Label>
                <Input
                  id="asset-name"
                  value={form.name}
                  maxLength={150}
                  aria-invalid={Boolean(formErrors.name)}
                  onChange={(e) => {
                    setForm({ ...form, name: e.target.value });
                    setFormErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                />
                {formErrors.name && <p className="text-xs text-destructive">{formErrors.name}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="asset-category">{t('assetFilterCategory')} *</Label>
                <Select
                  id="asset-category"
                  value={form.category}
                  aria-invalid={Boolean(formErrors.category)}
                  onChange={(e) => {
                    const nextCategory = e.target.value;
                    const previousFile = form.file;
                    const nextFile = previousFile && matchesRule(previousFile, ruleFor(nextCategory)) ? previousFile : null;
                    setForm({ ...form, category: nextCategory, file: nextFile });
                    setFormErrors((prev) => ({
                      ...prev,
                      category: undefined,
                      file: !editingId && nextFile === null && previousFile !== null
                        ? tp('assetFileTypeMismatch', { category: nextCategory, formats: ruleFor(nextCategory).formats })
                        : undefined,
                    }));
                  }}
                >
                  {(categories.length > 0 ? categories : FALLBACK_CATEGORIES).map((c) => (
                    <option key={c.code} value={c.code}>{c.label}</option>
                  ))}
                </Select>
                {formErrors.category && <p className="text-xs text-destructive">{formErrors.category}</p>}
                <p className="text-xs text-muted-foreground">
                  {tp('assetAcceptHint', { formats: formRule.formats })}
                </p>
              </div>
              {!editingId && (
                <div className="space-y-1.5">
                  <Label htmlFor="asset-file">{t('assetAdd')} *</Label>
                  <Input
                    id="asset-file"
                    key={form.category}
                    type="file"
                    accept={formRule.accept}
                    aria-invalid={Boolean(formErrors.file)}
                    onChange={(e) => {
                      const nextFile = e.target.files?.[0] ?? null;
                      setForm({ ...form, file: nextFile });
                      setFormErrors((prev) => ({ ...prev, file: validateFile(nextFile, form.category) }));
                    }}
                  />
                  {formErrors.file && <p className="text-xs text-destructive">{formErrors.file}</p>}
                </div>
              )}
              {actionError && <Alert variant="error">{actionError}</Alert>}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={closeDialog}>{t('cancel')}</Button>
                <Button type="button" disabled={uploading} onClick={saveForm}>
                  {uploading ? t('assetUploading') : t('tableSave')}
                </Button>
              </div>
            </div>
          </DataTableDialog>
        )}

        {preview && (
          <DataTableDialog title={t('assetPreviewTitle')} onClose={() => setPreview(null)}>
            <div className="space-y-3">
              <p className="font-medium">{preview.name}</p>
              <p className="text-xs text-muted-foreground">
                {categoryLabel(preview.category)} · {formatSize(preview.sizeBytes)}
              </p>
              <AuthenticatedMedia asset={preview} variant="full" />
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
