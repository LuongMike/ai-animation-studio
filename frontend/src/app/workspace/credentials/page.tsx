'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';

import { useI18n } from '@/components/auth/i18n-provider';
import { RequireAuth } from '@/components/auth/require-auth';
import { DataTable, DataTableDialog } from '@/components/shared/data-table';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { apiClient } from '@/services/api-client';
import type { DataTableColumn, DataTableRowAction } from '@/components/shared/data-table';
import type { CapabilityProfile, CredentialModel, CredentialProfile } from '@/types/auth';

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

interface FormState {
  name: string;
  capability: string;
  secret: string;
  gcpProjectId: string;
  gcpRegion: string;
}

const EMPTY_FORM: FormState = {
  name: '',
  capability: 'AI_STUDIO_KEY',
  secret: '',
  gcpProjectId: '',
  gcpRegion: '',
};

export default function CredentialsPage() {
  const { t } = useI18n();
  const [rows, setRows] = useState<CredentialProfile[]>([]);
  const [capabilities, setCapabilities] = useState<CapabilityProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [form, setForm] = useState<FormState | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [models, setModels] = useState<CredentialModel[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([apiClient.listCredentials(), apiClient.listCapabilities()])
      .then(([profiles, caps]) => {
        if (!cancelled) {
          setRows(profiles);
          setCapabilities(caps);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : t('error'));
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [reloadToken, t]);

  const reload = () => {
    setLoading(true);
    setError(null);
    setReloadToken((token) => token + 1);
  };

  const capabilityLabel = (code: string) =>
    code === 'GCP_VERTEX' ? t('credCapabilityVertex') : t('credCapabilityAiStudio');

  const statusLabel = (status: string) => {
    if (status === 'VALID') return t('credStatusValid');
    if (status === 'INVALID') return t('credStatusInvalid');
    return t('credStatusUnverified');
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setMessage(null);
  };

  const openEdit = (row: CredentialProfile) => {
    setEditingId(row.id);
    setForm({
      name: row.name,
      capability: row.capability,
      secret: '',
      gcpProjectId: row.gcpProjectId ?? '',
      gcpRegion: row.gcpRegion ?? '',
    });
    setError(null);
    setMessage(null);
  };

  const saveForm = async () => {
    if (!form) return;
    if (!form.name.trim() || (!editingId && !form.secret.trim())) {
      setError(t('error'));
      return;
    }
    const body = {
      name: form.name.trim(),
      capability: form.capability,
      secret: form.secret.trim(),
      gcpProjectId: form.gcpProjectId.trim(),
      gcpRegion: form.gcpRegion.trim(),
    };
    try {
      if (editingId) {
        await apiClient.updateCredential(editingId, body);
      } else {
        await apiClient.createCredential(body);
      }
      setForm(null);
      setMessage(t('credSaved'));
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error'));
    }
  };

  const validateRow = async (row: CredentialProfile) => {
    try {
      const result = await apiClient.validateCredential(row.id);
      setError(null);
      setMessage(result.status === 'VALID' ? t('credValidated') : t('credValidationFailed'));
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error'));
    }
  };

  const showModels = async (row: CredentialProfile) => {
    try {
      setModels(await apiClient.listCredentialModels(row.id));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error'));
    }
  };

  const deleteRow = async (row: CredentialProfile) => {
    if (!window.confirm(t('credConfirmDelete'))) return;
    try {
      await apiClient.deleteCredential(row.id);
      setError(null);
      setMessage(t('credDeleted'));
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error'));
    }
  };

  const columns: DataTableColumn<CredentialProfile>[] = [
    { key: 'name', header: t('credColName'), render: (row) => <span className="font-medium">{row.name}</span> },
    { key: 'capability', header: t('credColCapability'), render: (row) => capabilityLabel(row.capability) },
    { key: 'secret', header: t('credColSecret'), render: (row) => <span className="font-mono text-xs">{row.maskedSecret}</span> },
    {
      key: 'project',
      header: t('credColProject'),
      render: (row) => row.gcpProjectId ? `${row.gcpProjectId} / ${row.gcpRegion ?? '—'}` : '—',
    },
    {
      key: 'status',
      header: t('credColStatus'),
      render: (row) => (
        <Badge variant={row.status === 'VALID' ? 'success' : row.status === 'INVALID' ? 'destructive' : 'outline'}>
          {statusLabel(row.status)}
        </Badge>
      ),
    },
    { key: 'validated', header: t('credColValidated'), render: (row) => formatDate(row.lastValidatedAt) },
  ];

  const rowActions: DataTableRowAction<CredentialProfile>[] = [
    { label: t('credValidate'), icon: <ShieldCheck className="h-3.5 w-3.5" />, variant: 'outline', onClick: validateRow },
    { label: t('credModels'), icon: <CheckCircle2 className="h-3.5 w-3.5" />, variant: 'ghost', onClick: showModels },
    { label: t('tableEdit'), icon: <Pencil className="h-3.5 w-3.5" />, variant: 'outline', onClick: openEdit },
    { label: t('credDelete'), icon: <Trash2 className="h-3.5 w-3.5" />, variant: 'destructive', onClick: deleteRow },
  ];

  return (
    <RequireAuth permission="credential:manage">
      <div className="mx-auto h-full w-full max-w-none space-y-5 overflow-y-auto px-6 py-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight">{t('credTitle')}</h1>
            <p className="text-sm text-muted-foreground">{t('credSubtitle')}</p>
          </div>
          <Button type="button" onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" />
            {t('credAdd')}
          </Button>
        </div>

        <Card variant="soft">
          <CardContent className="flex flex-wrap gap-3 pt-4 text-xs text-muted-foreground">
            {capabilities.map((cap) => (
              <span key={cap.code} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1">
                <KeyRound className="h-3.5 w-3.5" />
                {cap.label}: {cap.configured ? statusLabel('VALID') : statusLabel('UNVERIFIED')}
              </span>
            ))}
          </CardContent>
        </Card>

        <DataTable<CredentialProfile>
          id="credentials"
          title={t('credTitle')}
          subtitle={t('credSubtitle')}
          columns={columns}
          rows={rows}
          getRowKey={(row) => row.id}
          page={0}
          totalPages={1}
          total={rows.length}
          loading={loading}
          onPageChange={() => undefined}
          rowActions={rowActions}
          successMessage={message}
          errorMessage={error}
          emptyMessage={t('credNoModels')}
        />

        {form && (
          <DataTableDialog
            title={editingId ? t('credEdit') : t('credAdd')}
            onClose={() => setForm(null)}
          >
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="cred-name">{t('credFieldName')}</Label>
                <Input
                  id="cred-name"
                  value={form.name}
                  maxLength={100}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cred-capability">{t('credFieldCapability')}</Label>
                <Select
                  id="cred-capability"
                  value={form.capability}
                  onChange={(e) => setForm({ ...form, capability: e.target.value })}
                >
                  <option value="AI_STUDIO_KEY">{t('credCapabilityAiStudio')}</option>
                  <option value="GCP_VERTEX">{t('credCapabilityVertex')}</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cred-secret">{editingId ? t('credFieldSecretEdit') : t('credFieldSecret')}</Label>
                <Input
                  id="cred-secret"
                  type="password"
                  autoComplete="off"
                  value={form.secret}
                  onChange={(e) => setForm({ ...form, secret: e.target.value })}
                />
              </div>
              {form.capability === 'GCP_VERTEX' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="cred-project">{t('credFieldProject')}</Label>
                    <Input
                      id="cred-project"
                      value={form.gcpProjectId}
                      onChange={(e) => setForm({ ...form, gcpProjectId: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cred-region">{t('credFieldRegion')}</Label>
                    <Input
                      id="cred-region"
                      value={form.gcpRegion}
                      onChange={(e) => setForm({ ...form, gcpRegion: e.target.value })}
                    />
                  </div>
                </div>
              )}
              {error && <Alert variant="error">{error}</Alert>}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setForm(null)}>{t('cancel')}</Button>
                <Button type="button" onClick={saveForm}>{t('tableSave')}</Button>
              </div>
            </div>
          </DataTableDialog>
        )}

        {models && (
          <DataTableDialog
            title={t('credModels')}
            onClose={() => setModels(null)}
          >
            <div className="space-y-2">
              {models.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('credNoModels')}</p>
              ) : (
                <ul className="max-h-72 space-y-1.5 overflow-y-auto text-sm">
                  {models.map((model) => (
                    <li key={model.id} className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                      <span className="font-medium">{model.displayName}</span>
                      <span className="font-mono text-xs text-muted-foreground">{model.id}</span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex justify-end">
                <Button type="button" variant="outline" onClick={() => setModels(null)}>{t('tableClose')}</Button>
              </div>
            </div>
          </DataTableDialog>
        )}
      </div>
    </RequireAuth>
  );
}
