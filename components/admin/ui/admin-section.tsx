import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function AdminSection({
  title,
  description,
  children,
  className,
  contentClassName,
  action,
  flush,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  action?: ReactNode;
  /** Remove inner padding (e.g. full-bleed tables). */
  flush?: boolean;
}) {
  const hasHeader = Boolean(title || description || action);

  return (
    <section
      className={cn(
        'overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)]',
        className,
      )}
    >
      {hasHeader ? (
        <div className="flex items-start justify-between gap-4 border-b border-border/60 px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            {title ? (
              <h2 className="text-[14px] font-semibold tracking-tight text-[var(--admin-navy)]">{title}</h2>
            ) : null}
            {description ? (
              <p className="mt-0.5 hidden text-xs text-muted-foreground sm:line-clamp-1 sm:block">
                {description}
              </p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      <div className={cn(!flush && 'p-4 sm:p-5', contentClassName)}>{children}</div>
    </section>
  );
}

export function AdminToolbar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between',
        className,
      )}
    >
      {children}
    </div>
  );
}
