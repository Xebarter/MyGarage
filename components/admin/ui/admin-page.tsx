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
        'mx-auto w-full space-y-6 px-4 py-6 md:px-8 md:py-8',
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
        'flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between',
        className,
      )}
    >
      <div className="min-w-0 space-y-1">
        <h1 className="text-[1.5rem] font-semibold tracking-tight text-foreground md:text-[1.65rem]">
          {title}
        </h1>
        {description ? (
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
