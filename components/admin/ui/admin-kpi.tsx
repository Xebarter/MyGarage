'use client';

import type { ComponentType, ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export type AdminKpiTone = 'primary' | 'mint' | 'turquoise' | 'lavender' | 'coral' | 'orange' | 'muted';

const toneWell: Record<AdminKpiTone, string> = {
  primary: 'bg-primary/15 text-primary',
  mint: 'bg-[color-mix(in_oklch,var(--admin-mint)_36%,white)] text-[oklch(0.38_0.1_170)]',
  turquoise: 'bg-[color-mix(in_oklch,var(--admin-turquoise)_36%,white)] text-[oklch(0.36_0.1_210)]',
  lavender: 'bg-[color-mix(in_oklch,var(--admin-lavender)_36%,white)] text-[oklch(0.38_0.1_300)]',
  coral: 'bg-[color-mix(in_oklch,var(--admin-coral)_36%,white)] text-[oklch(0.42_0.14_30)]',
  orange: 'bg-[color-mix(in_oklch,var(--admin-orange)_36%,white)] text-[oklch(0.42_0.12_55)]',
  muted: 'bg-muted text-muted-foreground',
};

const toneSurface: Record<AdminKpiTone, string> = {
  primary: 'border-primary/30 bg-[color-mix(in_oklch,var(--primary)_7%,white)]',
  mint: 'border-[color-mix(in_oklch,var(--admin-mint)_45%,transparent)] bg-[color-mix(in_oklch,var(--admin-mint)_14%,white)]',
  turquoise:
    'border-[color-mix(in_oklch,var(--admin-turquoise)_45%,transparent)] bg-[color-mix(in_oklch,var(--admin-turquoise)_14%,white)]',
  lavender:
    'border-[color-mix(in_oklch,var(--admin-lavender)_45%,transparent)] bg-[color-mix(in_oklch,var(--admin-lavender)_14%,white)]',
  coral:
    'border-[color-mix(in_oklch,var(--admin-coral)_45%,transparent)] bg-[color-mix(in_oklch,var(--admin-coral)_12%,white)]',
  orange:
    'border-[color-mix(in_oklch,var(--admin-orange)_45%,transparent)] bg-[color-mix(in_oklch,var(--admin-orange)_14%,white)]',
  muted: 'border-border/70 bg-card',
};

export function AdminKpi({
  label,
  value,
  sub,
  trend,
  icon: Icon,
  active,
  onClick,
  className,
  trendNode,
  tone = 'muted',
}: {
  label: string;
  value: string;
  sub?: string;
  trend?: { pct: number; label: string };
  icon?: ComponentType<{ className?: string }>;
  active?: boolean;
  onClick?: () => void;
  className?: string;
  trendNode?: ReactNode;
  tone?: AdminKpiTone;
}) {
  const up = trend && trend.pct >= 0;
  const interactive = typeof onClick === 'function';
  const classNames = cn(
    'relative w-full rounded-2xl border p-3 text-left shadow-[var(--admin-shadow-sm)] transition-all duration-200 sm:p-4',
    toneSurface[tone],
    active && 'ring-1 ring-primary/20 shadow-[var(--admin-shadow-md)]',
    interactive && !active && 'hover:shadow-[var(--admin-shadow-md)]',
    interactive && 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
    className,
  );

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-medium text-muted-foreground">{label}</p>
          <p className="mt-1 text-[1.2rem] font-semibold tabular-nums tracking-tight text-[var(--admin-navy)] sm:mt-1.5 sm:text-[1.35rem] md:text-[1.45rem]">
            {value}
          </p>
        </div>
        {Icon ? (
          <span
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
              toneWell[tone],
            )}
            aria-hidden
          >
            <Icon className="h-4 w-4" />
          </span>
        ) : null}
      </div>
      {sub ? (
        <p className="mt-2 hidden text-xs text-muted-foreground sm:line-clamp-2 sm:block">{sub}</p>
      ) : null}
      {trendNode}
      {!trendNode && trend ? (
        <p
          className={cn(
            'mt-2 inline-flex items-center gap-0.5 text-[11px] font-medium',
            up ? 'text-[oklch(0.42_0.08_170)]' : 'text-[oklch(0.45_0.12_30)]',
          )}
        >
          {up ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
          {Math.abs(trend.pct).toFixed(1)}% {trend.label}
        </p>
      ) : null}
    </>
  );

  if (interactive) {
    return (
      <button type="button" onClick={onClick} className={classNames}>
        {body}
      </button>
    );
  }

  return <div className={classNames}>{body}</div>;
}

export function AdminKpiGrid({
  children,
  className,
  cols = 4,
}: {
  children: ReactNode;
  className?: string;
  cols?: 2 | 3 | 4 | 5;
}) {
  return (
    <div
      className={cn(
        'grid gap-2.5 sm:gap-3 md:gap-4',
        cols === 2 && 'grid-cols-1 sm:grid-cols-2',
        cols === 3 && 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
        cols === 4 && 'grid-cols-2 lg:grid-cols-4',
        cols === 5 && 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-5',
        className,
      )}
    >
      {children}
    </div>
  );
}
