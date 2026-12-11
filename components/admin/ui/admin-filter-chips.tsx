'use client';

import { cn } from '@/lib/utils';

export type AdminFilterChip = {
  value: string;
  label: string;
  count?: number;
};

export function AdminFilterChips({
  options,
  value,
  onChange,
  className,
  size = 'default',
}: {
  options: AdminFilterChip[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  size?: 'default' | 'sm';
}) {
  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-border/70 bg-muted/50 p-1 [scrollbar-width:thin] sm:flex-wrap sm:overflow-visible',
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-xl font-medium transition-all duration-200 touch-manipulation',
              size === 'sm' ? 'min-h-8 px-2.5 py-1 text-[12px]' : 'min-h-9 px-3 py-1.5 text-[13px]',
              active
                ? 'bg-card text-[var(--admin-navy)] shadow-[var(--admin-shadow-sm)]'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <span>{opt.label}</span>
            {typeof opt.count === 'number' ? (
              <span
                className={cn(
                  'tabular-nums',
                  active ? 'text-muted-foreground' : 'text-muted-foreground/80',
                )}
              >
                {opt.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
