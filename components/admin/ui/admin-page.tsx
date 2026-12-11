import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function AdminPage({
  children,
  className,
  narrow,
}: {
  children: ReactNode;
  className?: string;
  /** Slightly narrower content (forms / composers). */
  narrow?: boolean;
}) {
  return (
    <div
      className={cn(
        'mx-auto w-full space-y-4 px-3 py-4 sm:space-y-5 sm:px-5 md:space-y-6 md:px-8 md:py-8',
        narrow ? 'max-w-[1100px]' : 'max-w-[1400px]',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function AdminPageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4',
        className,
      )}
    >
      <div className="min-w-0 space-y-0.5">
        <h1 className="text-[1.35rem] font-semibold tracking-tight text-[var(--admin-navy)] sm:text-[1.5rem] md:text-[1.65rem]">
          {title}
        </h1>
        {description ? (
          <p className="hidden max-w-xl text-sm text-muted-foreground sm:line-clamp-2 sm:block">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}
