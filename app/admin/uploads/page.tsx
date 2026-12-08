'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileArchive,
  Loader2,
  RefreshCw,
  Store,
  Trash2,
  Truck,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  AdminError,
  AdminKpi,
  AdminKpiGrid,
  AdminPage,
  AdminPageHeader,
  AdminPageSkeleton,
  AdminSection,
} from '@/components/admin/ui';
import {
  MOBILE_APP_AUDIENCES,
  MOBILE_APP_BUCKET,
  MOBILE_APP_COPY,
  MOBILE_APP_MAX_BYTES,
  MOBILE_APP_PLATFORMS,
  appContentType,
  appFileExtension,
  formatFileSize,
  startAppDownload,
  validateAppUpload,
  type MobileAppAudience,
  type MobileAppPlatform,
} from '@/lib/mobile-apps';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

type AdminRelease = {
  audience: MobileAppAudience;
  platform: MobileAppPlatform;
  fileName: string;
  fileSize: number;
  versionLabel: string;
  notes: string;
  updatedAt: string;
  downloadUrl: string | null;
};

type AudienceSlots = Record<MobileAppPlatform, AdminRelease | null>;
type ReleaseMap = Record<MobileAppAudience, AudienceSlots>;

const EMPTY_SLOTS: AudienceSlots = { android: null, ios: null };
const EMPTY_RELEASES: ReleaseMap = {
  public: { ...EMPTY_SLOTS },
  vendor: { ...EMPTY_SLOTS },
  services: { ...EMPTY_SLOTS },
};

const AUDIENCE_META: Record<
  MobileAppAudience,
  { kicker: string; Icon: typeof Store }
> = {
  public: { kicker: 'Buyers', Icon: Store },
  vendor: { kicker: 'Suppliers', Icon: Truck },
  services: { kicker: 'Providers', Icon: Wrench },
};

function formatUpdated(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function formatRelative(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 14) return `${days}d ago`;
  return formatUpdated(iso);
}

export default function AdminUploadsPage() {
  const [releases, setReleases] = useState<ReleaseMap>(EMPTY_RELEASES);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/admin/mobile-apps', { cache: 'no-store' });
      const body = (await res.json().catch(() => null)) as { error?: string; releases?: ReleaseMap } | null;
      if (!res.ok || !body?.releases) {
        throw new Error(body?.error || 'Could not load app uploads.');
      }
      setReleases({
        public: { android: body.releases.public?.android ?? null, ios: body.releases.public?.ios ?? null },
        vendor: { android: body.releases.vendor?.android ?? null, ios: body.releases.vendor?.ios ?? null },
        services: { android: body.releases.services?.android ?? null, ios: body.releases.services?.ios ?? null },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not load app uploads.';
      setLoadError(message);
      if (silent) toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const published = useMemo(
    () =>
      MOBILE_APP_AUDIENCES.reduce(
        (count, audience) => count + MOBILE_APP_PLATFORMS.filter((platform) => releases[audience][platform]).length,
        0,
      ),
    [releases],
  );
  const latest = useMemo(() => {
    const stamps = MOBILE_APP_AUDIENCES.flatMap((audience) =>
      MOBILE_APP_PLATFORMS.map((platform) => releases[audience][platform]?.updatedAt),
    ).filter((value): value is string => Boolean(value));
    if (!stamps.length) return '';
    return stamps.sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0] ?? '';
  }, [releases]);

  if (loading && !latest && published === 0) {
    return <AdminPageSkeleton />;
  }

  return (
    <AdminPage>
      <AdminPageHeader
        title="App uploads"
        description="Publish Android and iOS builds for buyers, suppliers, and service providers. A missing build shows as coming soon."
        actions={
          <Button type="button" variant="outline" size="sm" onClick={() => void load(true)} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Refresh
          </Button>
        }
      />

      <AdminKpiGrid cols={3}>
        <AdminKpi label="Published" value={loading ? '—' : `${published} of 6`} sub="Android and iOS builds" />
        <AdminKpi
          label="Last release"
          value={latest ? formatRelative(latest) : loading ? '—' : 'None yet'}
          sub={latest ? formatUpdated(latest) : 'No files uploaded'}
        />
        <AdminKpi label="File limit" value="75 MB" sub="APK or IPA · signed download links" />
      </AdminKpiGrid>

      {loadError ? (
        <AdminError
          title="Could not load uploads"
          description={loadError}
          action={
            <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
              Try again
            </Button>
          }
        />
      ) : null}

      <div className="grid gap-6 xl:grid-cols-3">
        {MOBILE_APP_AUDIENCES.map((audience) => (
          <AppReleaseCard
            key={audience}
            audience={audience}
            slots={releases[audience]}
            loading={loading}
            onChanged={() => void load(true)}
          />
        ))}
      </div>
    </AdminPage>
  );
}

function AppReleaseCard({
  audience,
  slots,
  loading,
  onChanged,
}: {
  audience: MobileAppAudience;
  slots: AudienceSlots;
  loading: boolean;
  onChanged: () => void;
}) {
  const copy = MOBILE_APP_COPY[audience];
  const meta = AUDIENCE_META[audience];
  const Icon = meta.Icon;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [platform, setPlatform] = useState<MobileAppPlatform>('android');
  const release = slots[platform];
  const platformLabel = platform === 'ios' ? 'iOS' : 'Android';
  const fileInputRefKey = `${audience}-${platform}`;
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [versionLabel, setVersionLabel] = useState(release?.versionLabel ?? '');
  const [notes, setNotes] = useState(release?.notes ?? '');
  const [busy, setBusy] = useState<'prepare' | 'upload' | 'confirm' | 'remove' | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  useEffect(() => {
    setVersionLabel(release?.versionLabel ?? '');
    setNotes(release?.notes ?? '');
    setFile(null);
    setFileError('');
    setConfirmRemove(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [platform, release?.updatedAt, release?.versionLabel, release?.notes]);

  function chooseFile(next: File | null) {
    setConfirmRemove(false);
    if (!next) {
      setFile(null);
      setFileError('');
      return;
    }
    const invalid = validateAppUpload(platform, next.name, next.type, next.size);
    setFile(next);
    setFileError(invalid ?? '');
  }

  async function upload() {
    if (!file) {
      toast.error(platform === 'ios' ? 'Choose an IPA file.' : 'Choose an APK file.');
      return;
    }
    const invalid = validateAppUpload(platform, file.name, file.type, file.size);
    if (invalid) {
      setFileError(invalid);
      toast.error(invalid);
      return;
    }

    setBusy('prepare');
    try {
      const contentType = appContentType(platform, file.type);
      const prepRes = await fetch('/api/admin/mobile-apps/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audience,
          platform,
          fileName: file.name,
          fileSize: file.size,
          contentType,
        }),
      });
      const prep = (await prepRes.json().catch(() => null)) as {
        error?: string;
        path?: string;
        token?: string;
        contentType?: string;
      } | null;
      if (!prepRes.ok || !prep?.path || !prep.token) {
        throw new Error(prep?.error || 'Could not start the upload.');
      }

      setBusy('upload');
      const uploadType = prep.contentType || contentType;
      const apkFile = file.type === uploadType ? file : new File([file], file.name, { type: uploadType });
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from(MOBILE_APP_BUCKET)
        .uploadToSignedUrl(prep.path, prep.token, apkFile, {
          contentType: uploadType,
        });
      if (uploadError) {
        const detail = uploadError.message || 'Upload failed.';
        if (/maximum allowed size|payload too large|entity too large/i.test(detail)) {
          throw new Error(
            'This file is over the storage size cap. In Supabase, open Storage settings and set the global file size limit to 75 MB, then try again.',
          );
        }
        throw new Error(detail);
      }

      setBusy('confirm');
      const confirmRes = await fetch('/api/admin/mobile-apps/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audience,
          platform,
          storagePath: prep.path,
          fileName: file.name,
          fileSize: file.size,
          versionLabel,
          notes,
        }),
      });
      const confirmed = (await confirmRes.json().catch(() => null)) as { error?: string } | null;
      if (!confirmRes.ok) {
        throw new Error(confirmed?.error || 'Could not save the upload.');
      }

      setFile(null);
      setFileError('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      toast.success(`${copy.adminTitle} ${platformLabel} updated.`);
      onChanged();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (!release) return;
    setBusy('remove');
    try {
      const res = await fetch(`/api/admin/mobile-apps/${audience}?platform=${platform}`, { method: 'DELETE' });
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(body?.error || 'Could not remove the app.');
      setFile(null);
      setFileError('');
      setConfirmRemove(false);
      toast.success(`${copy.adminTitle} ${platformLabel} removed.`);
      onChanged();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not remove the app.');
    } finally {
      setBusy(null);
    }
  }

  const busyLabel =
    busy === 'prepare' ? 'Preparing upload…' : busy === 'upload' ? `Uploading ${platformLabel}…` : busy === 'confirm' ? 'Publishing release…' : '';

  return (
    <AdminSection
      title={copy.adminTitle}
      description={copy.description}
      className="flex flex-col"
      contentClassName="flex flex-1 flex-col gap-4 pt-0"
    >
      <div className="flex items-center gap-3 border-b border-border px-4 pb-4 sm:px-5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <p className="text-xs font-medium text-muted-foreground">{meta.kicker}</p>
      </div>

      <div className="grid grid-cols-2 gap-2 px-4 sm:px-5">
        {MOBILE_APP_PLATFORMS.map((item) => {
          const live = Boolean(slots[item]);
          const selected = platform === item;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setPlatform(item)}
              className={cn(
                'rounded-md border px-3 py-2 text-left transition-colors',
                selected ? 'border-border bg-muted/50 ring-1 ring-border' : 'border-border bg-background hover:bg-muted/40',
              )}
            >
              <span className="block text-sm font-medium text-foreground">{item === 'ios' ? 'iOS' : 'Android'}</span>
              <span className={cn('mt-0.5 block text-[11px]', live ? 'text-foreground' : 'text-muted-foreground')}>
                {live ? 'Live' : 'Not published'}
              </span>
            </button>
          );
        })}
      </div>

      <div className="px-4 sm:px-5">
        {loading && !release ? (
          <div className="animate-pulse space-y-3 rounded-lg border border-border bg-muted/30 px-4 py-4">
            <div className="h-3 w-16 rounded bg-muted" />
            <div className="h-4 w-3/4 rounded bg-muted" />
            <div className="h-3 w-1/2 rounded bg-muted" />
          </div>
        ) : release ? (
          <div className="rounded-lg border border-border bg-muted/20 px-4 py-4">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
                Live
              </span>
              {release.versionLabel ? (
                <span className="rounded-md border border-border bg-background px-2 py-0.5 text-xs font-medium">
                  v{release.versionLabel}
                </span>
              ) : null}
            </div>
            <p className="mt-3 truncate text-sm font-medium text-foreground" title={release.fileName}>
              {release.fileName}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatFileSize(release.fileSize)}
              {release.updatedAt ? ` · Updated ${formatRelative(release.updatedAt)}` : ''}
            </p>
            {release.notes ? (
              <p className="mt-3 line-clamp-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                {release.notes}
              </p>
            ) : null}
            {release.downloadUrl ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => startAppDownload(release.downloadUrl!)}
              >
                <Download className="h-4 w-4" />
                Download build
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-border bg-muted/10 px-4 py-4">
            <p className="text-sm font-medium text-foreground">No build published</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {platformLabel} will show as coming soon until you publish a file.
            </p>
          </div>
        )}
      </div>

      <div className="mt-auto flex flex-1 flex-col gap-4 border-t border-border px-4 py-4 sm:px-5">
        <div className="space-y-2">
          <Label htmlFor={fileInputRefKey}>New {platformLabel} file</Label>
          <div
            onDragEnter={(event) => {
              event.preventDefault();
              if (busy === null) setDragOver(true);
            }}
            onDragOver={(event) => {
              event.preventDefault();
              if (busy === null) setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragOver(false);
              if (busy !== null) return;
              chooseFile(event.dataTransfer.files?.[0] ?? null);
            }}
            className={cn(
              'flex w-full items-center gap-3 rounded-lg border border-dashed px-3 py-3 text-left transition-colors',
              dragOver ? 'border-foreground/30 bg-muted/40' : 'border-border bg-background',
              fileError ? 'border-destructive/50' : '',
              busy !== null ? 'opacity-60' : '',
            )}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
              {file ? <FileArchive className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={busy !== null}
              className="min-w-0 flex-1 text-left disabled:cursor-not-allowed"
            >
              <span className="block truncate text-sm font-medium text-foreground">
                {file ? file.name : `Drop a ${platform === 'ios' ? 'IPA' : 'APK'} here, or browse`}
              </span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {file ? formatFileSize(file.size) : `${appFileExtension(platform).toUpperCase()} · up to ${formatFileSize(MOBILE_APP_MAX_BYTES)}`}
              </span>
            </button>
            {file ? (
              <button
                type="button"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Clear selected file"
                disabled={busy !== null}
                onClick={() => {
                  chooseFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
          <input
            ref={fileInputRef}
            id={fileInputRefKey}
            key={fileInputRefKey}
            type="file"
            accept={platform === 'ios' ? '.ipa,application/octet-stream' : '.apk,application/vnd.android.package-archive'}
            className="sr-only"
            disabled={busy !== null}
            onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
          />
          {fileError ? <p className="text-xs text-destructive">{fileError}</p> : null}
        </div>

        <div className="grid gap-4">
          <div className="space-y-2">
            <Label htmlFor={`${audience}-version`}>Version</Label>
            <Input
              id={`${audience}-version`}
              value={versionLabel}
              maxLength={80}
              placeholder="1.0.0"
              disabled={busy !== null}
              onChange={(event) => setVersionLabel(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${audience}-notes`}>Release notes</Label>
            <Textarea
              id={`${audience}-notes`}
              value={notes}
              maxLength={1000}
              rows={3}
              placeholder="What changed in this build"
              disabled={busy !== null}
              onChange={(event) => setNotes(event.target.value)}
            />
          </div>
        </div>

        {busy && busy !== 'remove' ? (
          <div className="space-y-2">
            <div className="h-1 overflow-hidden rounded-full bg-muted">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-foreground/20" />
            </div>
            <p className="text-xs text-muted-foreground">{busyLabel}</p>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button type="button" size="sm" onClick={() => void upload()} disabled={busy !== null || !file || Boolean(fileError)}>
            {busy && busy !== 'remove' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {release ? `Replace ${platformLabel}` : `Publish ${platformLabel}`}
          </Button>
          {release && !confirmRemove ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmRemove(true)} disabled={busy !== null}>
              <Trash2 className="h-4 w-4" />
              Remove
            </Button>
          ) : null}
          {release && confirmRemove ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-destructive/25 bg-destructive/[0.04] px-2 py-1.5">
              <span className="px-1 text-xs text-destructive">Remove the live build?</span>
              <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmRemove(false)} disabled={busy !== null}>
                Cancel
              </Button>
              <Button type="button" variant="destructive" size="sm" onClick={() => void remove()} disabled={busy !== null}>
                {busy === 'remove' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                Remove
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </AdminSection>
  );
}