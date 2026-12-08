'use client';

import type { ComponentType, ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AdminKpi } from '@/components/admin/ui';

export const analyticsTabTriggerClass =
  'relative inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium text-muted-foreground shadow-none transition-colors hover:bg-muted hover:text-foreground data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-border';

export const analyticsIntroClass =
  'flex min-w-0 flex-1 gap-4 rounded-lg border border-border bg-card p-5';

export const analyticsStatTileClass =
  'rounded-lg border border-border bg-card p-4';

export const ANALYTICS_CHART_COLORS = [
  'oklch(0.55 0.13 162)',
  'oklch(0.62 0.08 230)',
  'oklch(0.45 0.04 250)',
  'oklch(0.58 0.09 200)',
  'oklch(0.65 0.1 45)',
  'oklch(0.55 0.04 250)',
  'oklch(0.58 0.14 25)',
];

type MetricAccent = 'primary' | 'violet' | 'emerald' | 'amber' | 'sky' | 'indigo' | 'fuchsia' | 'teal';

/** Quiet Stripe-like KPI — accent kept for API compat but no longer paints rainbow bars. */
export function AnalyticsMetricCard({
  label,
  value,
  sub,
  trend,
  icon,
  accent: _accent = 'primary',
  className,
  trendNode,
}: {
  label: string;
  value: string;
  sub?: string;
  trend?: { pct: number; label: string };
  icon?: ComponentType<{ className?: string }>;
  accent?: MetricAccent;
  className?: string;
  trendNode?: ReactNode;
}) {
  void _accent;
  return (
    <AdminKpi
      label={label}
      value={value}
      sub={sub}
      trend={trend}
      icon={icon}
      className={className}
      trendNode={trendNode}
    />
  );
}

export function AnalyticsSectionCard({
  title,
  description,
  children,
  className,
  contentClassName,
  action,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  action?: ReactNode;
}) {
  return (
    <div className={cn('overflow-hidden rounded-lg border border-border bg-card', className)}>
      <div className="flex items-start justify-between gap-4 border-b border-border px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <h3 className="text-[14px] font-semibold tracking-tight text-foreground">{title}</h3>
          {description ? (
            <p className="mt-0.5 max-w-3xl text-xs leading-relaxed text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className={cn('p-4 sm:p-5', contentClassName)}>{children}</div>
    </div>
  );
}

export function AnalyticsPageSkeleton() {
  return (
    <div className="mx-auto max-w-[1400px] animate-pulse space-y-6 px-4 py-6 md:px-8 md:py-8">
      <div className="space-y-2">
        <div className="h-7 w-48 rounded-md bg-muted" />
        <div className="h-4 w-96 max-w-full rounded bg-muted/70" />
        <div className="mt-4 flex gap-2">
          <div className="h-9 w-24 rounded-md bg-muted" />
          <div className="h-9 w-28 rounded-md bg-muted" />
        </div>
      </div>
      <div className="h-12 rounded-lg border border-border bg-card" />
      <div className="flex gap-2 overflow-hidden">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-9 w-[5.5rem] shrink-0 rounded-md bg-muted/60" />
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-lg border border-border bg-card" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-72 rounded-lg border border-border bg-card" />
        <div className="h-72 rounded-lg border border-border bg-card" />
      </div>
    </div>
  );
}

/** Re-export trend icons for any local usage. */
export { ArrowDownRight, ArrowUpRight };
