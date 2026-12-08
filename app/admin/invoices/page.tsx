'use client';

import { useCallback, useEffect, useMemo, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  FileText,
  Loader2,
  Mail,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatUgx } from '@/lib/format-ugx';
import { cn } from '@/lib/utils';

type InvoiceListItem = {
  id: string;
  documentType: 'invoice' | 'receipt';
  documentNumber: string | null;
  status: 'draft' | 'issued' | 'paid' | 'void';
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  totalAmount: number;
  issueDate: string | null;
  createdAt: string;
  emailedAt: string | null;
};

type Stats = {
  total: number;
  draft: number;
  issued: number;
  paid: number;
  void: number;
  draftTotal: number;
  issuedTotal: number;
  paidTotal: number;
};

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'draft', label: 'Draft' },
  { id: 'issued', label: 'Issued' },
  { id: 'paid', label: 'Paid' },
  { id: 'void', label: 'Void' },
] as const;

const TYPE_FILTERS = [
  { id: 'all', label: 'All docs' },
  { id: 'invoice', label: 'Invoices' },
  { id: 'receipt', label: 'Receipts' },
] as const;

function statusBadgeClass(status: InvoiceListItem['status']) {
  if (status === 'draft') return 'border-border/80 bg-muted/70 text-muted-foreground';
  if (status === 'issued') return 'border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-100';
  if (status === 'paid') return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100';
  return 'border-rose-500/30 bg-rose-500/10 text-rose-900 dark:text-rose-100';
}

function formatShortDate(value: string | null | undefined) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function AdminInvoicesPage() {
  const [items, setItems] = useState<InvoiceListItem[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [type, setType] = useState<(typeof TYPE_FILTERS)[number]['id']>('all');
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]['id']>('all');
  const [emailBusyId, setEmailBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (type !== 'all') params.set('type', type);
      if (status !== 'all') params.set('status', status);
      params.set('pageSize', '100');
      const res = await fetch(`/api/admin/invoices?${params.toString()}`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to load invoices');
      setItems(Array.isArray(json.items) ? json.items : []);
      setStats(json.stats ?? null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load invoices');
    } finally {
      setLoading(false);
    }
  }, [q, type, status]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 200);
    return () => window.clearTimeout(t);
  }, [load]);

  const emailDoc = async (id: string, e?: MouseEvent) => {
    e?.stopPropagation();
    setEmailBusyId(id);
    try {
      const res = await fetch(`/api/admin/invoices/${id}/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Email failed');
      toast.success(`Emailed to ${json.emailedTo}`);
      void load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Email failed');
    } finally {
      setEmailBusyId(null);
    }
  };

  const filterCount = useMemo(() => {
    return (id: (typeof STATUS_FILTERS)[number]['id']) => {
      if (!stats) return 0;
      if (id === 'all') return stats.total;
      return stats[id];
    };
  }, [stats]);

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-16 pt-5 md:px-8 md:pt-7">
      <header className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">Billing</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground md:text-[2.05rem]">
            Invoices
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Bill customers for catalog or walk-in items, then print or email the PDF.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
            Refresh
          </Button>
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link href="/admin/invoices/new?type=receipt">
              <Receipt className="h-4 w-4" />
              New receipt
            </Link>
          </Button>
          <Button asChild size="sm" className="rounded-full px-4 shadow-sm">
            <Link href="/admin/invoices/new">
              <Plus className="h-4 w-4" />
              New invoice
            </Link>
          </Button>
        </div>
      </header>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Open drafts', value: stats?.draft ?? 0, money: stats?.draftTotal ?? 0 },
          { label: 'Awaiting payment', value: stats?.issued ?? 0, money: stats?.issuedTotal ?? 0 },
          { label: 'Paid', value: stats?.paid ?? 0, money: stats?.paidTotal ?? 0 },
          { label: 'All documents', value: stats?.total ?? 0, money: null as number | null },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-border/60 bg-card/90 px-4 py-3.5 shadow-[0_8px_24px_rgba(24,40,28,0.04)]"
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              {card.label}
            </p>
            <p className="mt-1.5 text-2xl font-semibold tabular-nums tracking-tight">{card.value}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {card.money == null ? 'Invoices & receipts' : formatUgx(card.money)}
            </p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => setStatus(filter.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                status === filter.id
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {filter.label}
              <span className="tabular-nums opacity-80">{filterCount(filter.id)}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-1.5">
            {TYPE_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setType(filter.id)}
                className={cn(
                  'rounded-full px-3 py-1.5 text-xs font-medium transition',
                  type === filter.id
                    ? 'bg-foreground text-background'
                    : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="rounded-full border-border/70 bg-card pl-9"
              placeholder="Search number or customer"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[0_12px_40px_rgba(24,40,28,0.04)]">
        {loading ? (
          <div className="flex items-center justify-center gap-2 px-6 py-20 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading documents…
          </div>
        ) : items.length === 0 ? (
          <div className="px-6 py-20 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <FileText className="h-5 w-5" />
            </div>
            <p className="mt-4 text-base font-semibold">No documents yet</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Create an invoice for a quote or order, or a receipt for a sale already paid.
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <Button asChild variant="outline" className="rounded-full">
                <Link href="/admin/invoices/new?type=receipt">New receipt</Link>
              </Button>
              <Button asChild className="rounded-full">
                <Link href="/admin/invoices/new">New invoice</Link>
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="divide-y divide-border/60 md:hidden">
              {items.map((item) => (
                <Link
                  key={item.id}
                  href={`/admin/invoices/${item.id}`}
                  className="block px-4 py-4 transition hover:bg-muted/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold tracking-tight">
                        {item.documentNumber ?? 'Draft'}
                      </p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {item.customerName || 'No customer'}
                      </p>
                    </div>
                    <Badge variant="outline" className={cn('capitalize', statusBadgeClass(item.status))}>
                      {item.status}
                    </Badge>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="capitalize text-muted-foreground">{item.documentType}</span>
                    <span className="font-semibold tabular-nums">{formatUgx(item.totalAmount)}</span>
                  </div>
                </Link>
              ))}
            </div>

            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Document</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="pr-5 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.id} className="group">
                      <TableCell className="pl-5">
                        <Link
                          href={`/admin/invoices/${item.id}`}
                          className="inline-flex flex-col gap-0.5"
                        >
                          <span className="font-semibold tracking-tight group-hover:text-primary">
                            {item.documentNumber ?? 'Draft'}
                          </span>
                          <span className="text-xs capitalize text-muted-foreground">
                            {item.documentType}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{item.customerName || '—'}</p>
                        <p className="text-xs text-muted-foreground">
                          {[item.customerEmail, item.customerPhone].filter(Boolean).join(' · ') ||
                            'Walk-in / no contact'}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn('capitalize', statusBadgeClass(item.status))}
                        >
                          {item.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {formatUgx(item.totalAmount)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatShortDate(item.issueDate || item.createdAt)}
                      </TableCell>
                      <TableCell className="pr-5">
                        <div className="flex items-center justify-end gap-1 opacity-70 transition group-hover:opacity-100">
                          <Button asChild variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                            <Link href={`/admin/invoices/${item.id}/print`} target="_blank">
                              <Printer className="h-4 w-4" />
                            </Link>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-full"
                            disabled={item.status === 'draft' || emailBusyId === item.id}
                            onClick={(e) => void emailDoc(item.id, e)}
                          >
                            {emailBusyId === item.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Mail className="h-4 w-4" />
                            )}
                          </Button>
                          <Button asChild variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                            <Link href={`/admin/invoices/${item.id}`}>
                              <ChevronRight className="h-4 w-4" />
                            </Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
