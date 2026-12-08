'use client';

import type { ComponentType, ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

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
}) {
  const up = trend && trend.pct >= 0;
  const interactive = typeof onClick === 'function';
  const classNames = cn(
    'relative w-full rounded-lg border bg-card p-4 text-left transition-colors',
    active
      ? 'border-primary/40 bg-primary/[0.04] ring-1 ring-primary/20'
      : 'border-border',
    interactive && !active && 'hover:border-border hover:bg-muted/40',
    interactive && 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
    className,
  );

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-medium text-muted-foreground">{label}</p>
          <p className="mt-1.5 text-[1.35rem] font-semibold tabular-nums tracking-tight text-foreground sm:text-[1.45rem]">
            {value}
          </p>
        </div>
        {Icon ? (
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"
            aria-hidden
          >
            <Icon className="h-4 w-4" />
          </span>
        ) : null}
      </div>
      {sub ? <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{sub}</p> : null}
      {trendNode}
      {!trendNode && trend ? (
        <p
          className={cn(
            'mt-2 inline-flex items-center gap-0.5 text-[11px] font-medium',
            up ? 'text-emerald-700' : 'text-rose-700',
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
        'grid gap-3',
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
