import { cn } from '@/lib/utils';

type StatusTone = 'neutral' | 'amber' | 'sky' | 'emerald' | 'rose' | 'violet';

const TONE_CLASS: Record<StatusTone, string> = {
  neutral: 'border-border/70 bg-muted/80 text-muted-foreground',
  amber:
    'border-[color-mix(in_oklch,var(--admin-orange)_35%,transparent)] bg-[color-mix(in_oklch,var(--admin-orange)_14%,white)] text-[oklch(0.42_0.1_55)]',
  sky: 'border-[color-mix(in_oklch,var(--admin-turquoise)_35%,transparent)] bg-[color-mix(in_oklch,var(--admin-turquoise)_14%,white)] text-[oklch(0.4_0.08_210)]',
  emerald:
    'border-[color-mix(in_oklch,var(--admin-mint)_40%,transparent)] bg-[color-mix(in_oklch,var(--admin-mint)_16%,white)] text-[oklch(0.4_0.08_170)]',
  rose: 'border-[color-mix(in_oklch,var(--admin-coral)_35%,transparent)] bg-[color-mix(in_oklch,var(--admin-coral)_12%,white)] text-[oklch(0.45_0.12_30)]',
  violet:
    'border-[color-mix(in_oklch,var(--admin-lavender)_40%,transparent)] bg-[color-mix(in_oklch,var(--admin-lavender)_16%,white)] text-[oklch(0.42_0.08_300)]',
};

const ORDER_STATUS: Record<string, { label: string; tone: StatusTone }> = {
  pending: { label: 'Pending', tone: 'amber' },
  confirmed: { label: 'Confirmed', tone: 'sky' },
  processing: { label: 'Processing', tone: 'sky' },
  shipped: { label: 'Shipped', tone: 'violet' },
  delivered: { label: 'Delivered', tone: 'emerald' },
  completed: { label: 'Completed', tone: 'emerald' },
  cancelled: { label: 'Cancelled', tone: 'rose' },
  canceled: { label: 'Cancelled', tone: 'rose' },
  refunded: { label: 'Refunded', tone: 'rose' },
};

const INVOICE_STATUS: Record<string, { label: string; tone: StatusTone }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  issued: { label: 'Issued', tone: 'sky' },
  sent: { label: 'Sent', tone: 'sky' },
  paid: { label: 'Paid', tone: 'emerald' },
  void: { label: 'Void', tone: 'rose' },
  overdue: { label: 'Overdue', tone: 'rose' },
};

const MESSAGE_STATUS: Record<string, { label: string; tone: StatusTone }> = {
  new: { label: 'New', tone: 'amber' },
  open: { label: 'Open', tone: 'amber' },
  in_progress: { label: 'In progress', tone: 'sky' },
  resolved: { label: 'Resolved', tone: 'emerald' },
  closed: { label: 'Closed', tone: 'neutral' },
  archived: { label: 'Archived', tone: 'neutral' },
};

const PAYMENT_STATUS: Record<string, { label: string; tone: StatusTone }> = {
  pending: { label: 'Pending', tone: 'amber' },
  processing: { label: 'Processing', tone: 'sky' },
  succeeded: { label: 'Succeeded', tone: 'emerald' },
  paid: { label: 'Paid', tone: 'emerald' },
  failed: { label: 'Failed', tone: 'rose' },
  refunded: { label: 'Refunded', tone: 'violet' },
  cancelled: { label: 'Cancelled', tone: 'rose' },
};

const DOMAIN_MAP = {
  order: ORDER_STATUS,
  invoice: INVOICE_STATUS,
  message: MESSAGE_STATUS,
  payment: PAYMENT_STATUS,
} as const;

export type AdminStatusDomain = keyof typeof DOMAIN_MAP;

function humanize(status: string): string {
  return status
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function adminStatusMeta(domain: AdminStatusDomain, status: string) {
  const key = (status || '').toLowerCase();
  const hit = DOMAIN_MAP[domain][key];
  return hit ?? { label: humanize(status || 'Unknown'), tone: 'neutral' as StatusTone };
}

export function AdminStatusBadge({
  domain,
  status,
  className,
  label: labelOverride,
}: {
  domain: AdminStatusDomain;
  status: string;
  className?: string;
  label?: string;
}) {
  const meta = adminStatusMeta(domain, status);
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-xl border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
        TONE_CLASS[meta.tone],
        className,
      )}
    >
      {labelOverride ?? meta.label}
    </span>
  );
}
