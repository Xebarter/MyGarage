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
        'inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-border bg-muted/40 p-1',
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
              'inline-flex items-center gap-1.5 rounded-md font-medium transition-colors',
              size === 'sm' ? 'px-2.5 py-1 text-[12px]' : 'px-3 py-1.5 text-[13px]',
              active
                ? 'bg-card text-foreground shadow-sm ring-1 ring-border'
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
