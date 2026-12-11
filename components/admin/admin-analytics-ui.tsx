'use client';

import type { ComponentType, ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AdminKpi, type AdminKpiTone } from '@/components/admin/ui/admin-kpi';

export const analyticsTabTriggerClass =
  'relative inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px] font-medium text-muted-foreground shadow-none transition-all duration-200 hover:bg-muted hover:text-foreground data-[state=active]:bg-card data-[state=active]:text-[var(--admin-navy)] data-[state=active]:shadow-[var(--admin-shadow-sm)]';

export const analyticsIntroClass =
  'flex min-w-0 flex-1 gap-4 rounded-2xl border border-border/70 bg-card p-5 shadow-[var(--admin-shadow-sm)]';

export const analyticsStatTileClass =
  'rounded-2xl border border-border/70 bg-card p-4 shadow-[var(--admin-shadow-sm)]';

/** Rich solid premium chart palette (no gradients) */
export const ANALYTICS_CHART_COLORS = [
  'oklch(0.52 0.14 162)',
  'oklch(0.62 0.12 195)',
  'oklch(0.58 0.14 300)',
  'oklch(0.68 0.14 55)',
  'oklch(0.62 0.14 30)',
  'oklch(0.55 0.1 250)',
  'oklch(0.48 0.08 230)',
];

type MetricAccent = 'primary' | 'violet' | 'emerald' | 'amber' | 'sky' | 'indigo' | 'fuchsia' | 'teal';

const accentToTone: Record<MetricAccent, AdminKpiTone> = {
  primary: 'primary',
  emerald: 'mint',
  teal: 'mint',
  sky: 'turquoise',
  indigo: 'turquoise',
  violet: 'lavender',
  fuchsia: 'lavender',
  amber: 'orange',
};

/** Soft UI KPI — accent maps to pastel icon wells. */
export function AnalyticsMetricCard({
  label,
  value,
  sub,
  trend,
  icon,
  accent = 'primary',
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
  return (
    <AdminKpi
      label={label}
      value={value}
      sub={sub}
      trend={trend}
      icon={icon}
      tone={accentToTone[accent] ?? 'muted'}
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
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)]',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b border-border/60 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <h3 className="text-[14px] font-semibold tracking-tight text-[var(--admin-navy)]">{title}</h3>
          {description ? (
            <p className="mt-0.5 hidden max-w-2xl text-xs text-muted-foreground sm:line-clamp-1 sm:block">
              {description}
            </p>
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
        <div className="h-7 w-48 rounded-xl bg-muted" />
        <div className="h-4 w-96 max-w-full rounded bg-muted/70" />
        <div className="mt-4 flex gap-2">
          <div className="h-9 w-24 rounded-xl bg-muted" />
          <div className="h-9 w-28 rounded-xl bg-muted" />
        </div>
      </div>
      <div className="h-12 rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)]" />
      <div className="flex gap-2 overflow-hidden">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-9 w-[5.5rem] shrink-0 rounded-xl bg-muted/60" />
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)]"
          />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-72 rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)]" />
        <div className="h-72 rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)]" />
      </div>
    </div>
  );
}

/** Re-export trend icons for any local usage. */
export { ArrowDownRight, ArrowUpRight };
