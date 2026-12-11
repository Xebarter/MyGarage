import type { ComponentType, ReactNode } from 'react';
import { AlertCircle, Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';

export function AdminEmpty({
  title = 'Nothing here yet',
  description,
  action,
  icon: Icon = Inbox,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  icon?: ComponentType<{ className?: string }>;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 px-4 py-12 text-center',
        className,
      )}
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground shadow-[var(--admin-shadow-sm)]">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div className="space-y-1">
        <p className="text-sm font-medium text-[var(--admin-navy)]">{title}</p>
        {description ? (
          <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}

export function AdminError({
  title = 'Something went wrong',
  description,
  action,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col gap-2 rounded-2xl border border-[color-mix(in_oklch,var(--admin-coral)_35%,transparent)] bg-[color-mix(in_oklch,var(--admin-coral)_8%,white)] px-4 py-3 shadow-[var(--admin-shadow-sm)] sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--admin-coral)]" aria-hidden />
        <div className="min-w-0">
          <p className="text-sm font-medium text-[var(--admin-navy)]">{title}</p>
          {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
        </div>
      </div>
      {action ? <div className="shrink-0 pl-6 sm:pl-0">{action}</div> : null}
    </div>
  );
}

export function AdminListSkeleton({
  rows = 6,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={cn('animate-pulse space-y-3', className)}>
      <div className="flex gap-3">
        <div className="h-9 w-48 rounded-xl bg-muted" />
        <div className="h-9 w-28 rounded-xl bg-muted" />
      </div>
      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)]">
        <div className="h-10 border-b border-border/60 bg-muted/40" />
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="flex h-12 items-center gap-4 border-b border-border/50 px-4 last:border-0"
          >
            <div className="h-3 w-24 rounded bg-muted" />
            <div className="h-3 w-40 rounded bg-muted/80" />
            <div className="ml-auto h-3 w-16 rounded bg-muted/70" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminPageSkeleton() {
  return (
    <div className="mx-auto max-w-[1400px] animate-pulse space-y-4 px-3 py-4 sm:space-y-5 sm:px-5 md:space-y-6 md:px-8 md:py-8">
      <div className="space-y-2">
        <div className="h-7 w-40 rounded-xl bg-muted sm:w-48" />
        <div className="hidden h-4 w-72 max-w-full rounded bg-muted/70 sm:block" />
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4 sm:gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-20 rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)] sm:h-24"
          />
        ))}
      </div>
      <div className="h-56 rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)] sm:h-72" />
    </div>
  );
}
