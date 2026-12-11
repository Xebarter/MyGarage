'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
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

import {
  AdminEmpty,
  AdminFilterChips,
  AdminKpi,
  AdminKpiGrid,
  AdminPage,
  AdminPageHeader,
  AdminPageSkeleton,
  AdminSection,
  AdminStatusBadge,
  AdminToolbar,
} from '@/components/admin/ui';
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
import {
  adminFetchJson,
  peekAdminQuery,
  setAdminQuery,
} from '@/lib/admin/admin-query-cache';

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

function formatShortDate(value: string | null | undefined) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function AdminInvoicesPage() {
  const [q, setQ] = useState('');
  const [type, setType] = useState<(typeof TYPE_FILTERS)[number]['id']>('all');
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]['id']>('all');
  const listKey = useMemo(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (type !== 'all') params.set('type', type);
    if (status !== 'all') params.set('status', status);
    params.set('pageSize', '100');
    return `/api/admin/invoices?${params.toString()}`;
  }, [q, type, status]);
  const initialCached = useRef(peekAdminQuery<{ items: InvoiceListItem[]; stats: Stats | null }>(listKey));
  const [items, setItems] = useState<InvoiceListItem[]>(initialCached.current?.items ?? []);
  const [stats, setStats] = useState<Stats | null>(initialCached.current?.stats ?? null);
  const [initialLoading, setInitialLoading] = useState(!initialCached.current);
  const [fetching, setFetching] = useState(false);
  const [emailBusyId, setEmailBusyId] = useState<string | null>(null);

  const load = useCallback(async (opts?: { force?: boolean }) => {
    setFetching(true);
    try {
      const json = await adminFetchJson<{
        items?: InvoiceListItem[];
        stats?: Stats | null;
        error?: string;
      }>(listKey, { force: opts?.force === true });
      const next = {
        items: Array.isArray(json.items) ? json.items : [],
        stats: json.stats ?? null,
      };
      setAdminQuery(listKey, next);
      setItems(next.items);
      setStats(next.stats);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load invoices');
    } finally {
      setInitialLoading(false);
      setFetching(false);
    }
  }, [listKey]);

  useEffect(() => {
    const cached = peekAdminQuery<{ items: InvoiceListItem[]; stats: Stats | null }>(listKey);
    if (cached) {
      setItems(cached.items);
      setStats(cached.stats);
      setInitialLoading(false);
    } else {
      setInitialLoading(true);
    }
    const t = window.setTimeout(() => void load({ force: !cached }), 200);
    return () => window.clearTimeout(t);
  }, [load, listKey]);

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

  const statusChipOptions = useMemo(
    () =>
      STATUS_FILTERS.map((filter) => ({
        value: filter.id,
        label: filter.label,
        count: !stats ? undefined : filter.id === 'all' ? stats.total : stats[filter.id],
      })),
    [stats],
  );

  if (initialLoading) {
    return <AdminPageSkeleton />;
  }

  return (
    <AdminPage>
      <AdminPageHeader
        title="Invoices"
        description="Create and send."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void load()}
              disabled={fetching}
            >
              <RefreshCw className={cn('h-4 w-4', fetching && 'animate-spin')} />
              Refresh
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/invoices/new?type=receipt">
                <Receipt className="h-4 w-4" />
                New receipt
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/admin/invoices/new">
                <Plus className="h-4 w-4" />
                New invoice
              </Link>
            </Button>
          </>
        }
      />

      <AdminKpiGrid>
        <AdminKpi
          label="Open drafts"
          value={String(stats?.draft ?? 0)}
          sub={formatUgx(stats?.draftTotal ?? 0)}
          icon={FileText}
        />
        <AdminKpi
          label="Awaiting payment"
          value={String(stats?.issued ?? 0)}
          sub={formatUgx(stats?.issuedTotal ?? 0)}
        />
        <AdminKpi
          label="Paid"
          value={String(stats?.paid ?? 0)}
          sub={formatUgx(stats?.paidTotal ?? 0)}
        />
        <AdminKpi
          label="All documents"
          value={String(stats?.total ?? 0)}
          sub="Invoices & receipts"
        />
      </AdminKpiGrid>

      <AdminToolbar>
        <AdminFilterChips
          options={statusChipOptions}
          value={status}
          onChange={(v) => setStatus(v as (typeof STATUS_FILTERS)[number]['id'])}
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <AdminFilterChips
            size="sm"
            options={TYPE_FILTERS.map((filter) => ({ value: filter.id, label: filter.label }))}
            value={type}
            onChange={(v) => setType(v as (typeof TYPE_FILTERS)[number]['id'])}
          />
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="border-border bg-background pl-9"
              placeholder="Search number or customer"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>
      </AdminToolbar>

      <AdminSection flush className={cn('transition-opacity', fetching && 'opacity-60')}>
        {items.length === 0 ? (
          <AdminEmpty
            icon={FileText}
            title="No documents yet"
            description="Start an invoice or receipt."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href="/admin/invoices/new?type=receipt">New receipt</Link>
                </Button>
                <Button asChild size="sm">
                  <Link href="/admin/invoices/new">New invoice</Link>
                </Button>
              </div>
            }
          />
        ) : (
          <>
            <div className="divide-y divide-border md:hidden">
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
                    <AdminStatusBadge domain="invoice" status={item.status} />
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
                          <span className="font-semibold tracking-tight group-hover:text-foreground">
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
                        <AdminStatusBadge domain="invoice" status={item.status} />
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {formatUgx(item.totalAmount)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatShortDate(item.issueDate || item.createdAt)}
                      </TableCell>
                      <TableCell className="pr-5">
                        <div className="flex items-center justify-end gap-1 opacity-70 transition group-hover:opacity-100">
                          <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                            <Link href={`/admin/invoices/${item.id}/print`} target="_blank">
                              <Printer className="h-4 w-4" />
                            </Link>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            disabled={item.status === 'draft' || emailBusyId === item.id}
                            onClick={(e) => void emailDoc(item.id, e)}
                          >
                            {emailBusyId === item.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Mail className="h-4 w-4" />
                            )}
                          </Button>
                          <Button asChild variant="ghost" size="icon" className="h-8 w-8">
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
      </AdminSection>
    </AdminPage>
  );
}
