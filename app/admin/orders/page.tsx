'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Order } from '@/lib/db';
import type { AdminUnifiedCommerceItem, CommercePipelineStage } from '@/lib/admin-commerce-feed';
import { productOrderStatusLabel } from '@/lib/product-order-status';
import { Eye, Search, Package, CheckCircle2, Clock3, ShoppingCart, RefreshCw, MapPin, Calendar, Wrench, X, Download } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { downloadOrdersCsv, type OrdersExportScope } from '@/lib/admin-orders-export';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AdminEmpty,
  AdminError,
  AdminFilterChips,
  AdminKpiGrid,
  AdminPage,
  AdminPageHeader,
  AdminPageSkeleton,
  AdminSection,
  AdminStatusBadge,
  AdminToolbar,
} from '@/components/admin/ui';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { formatUgx } from '@/lib/format-ugx';
import { AnalyticsMetricCard } from '@/components/admin/admin-analytics-ui';
import {
  adminFetchJson,
  invalidateAdminQuery,
  peekAdminQuery,
  setAdminQuery,
} from '@/lib/admin/admin-query-cache';

const TYPE_OPTIONS: { value: 'all' | 'product' | 'service'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'product', label: 'Products' },
  { value: 'service', label: 'Services' },
];

const PIPELINE_OPTIONS: { value: 'all' | CommercePipelineStage; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_flight', label: 'In progress' },
  { value: 'completed', label: 'Done' },
  { value: 'cancelled', label: 'Cancelled' },
];

const SERVICE_STATUSES = [
  'pending',
  'matched',
  'in_progress',
  'completed',
  'cancelled',
] as const;

function parseOrderDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function serviceStatusLabel(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' ');
}

function orderStatusLabel(row: AdminUnifiedCommerceItem): string {
  if (row.kind === 'product') {
    return productOrderStatusLabel(row.statusKey as Order['status']);
  }
  return serviceStatusLabel(row.statusKey);
}

function exportOrders(rows: AdminUnifiedCommerceItem[], scope: OrdersExportScope) {
  const count = downloadOrdersCsv(rows, scope);
  if (!count) {
    toast.error('Nothing to download');
    return;
  }
  toast.success(count === 1 ? 'Order downloaded' : `Downloaded ${count} orders`);
}

const ORDERS_FEED_KEY = '/api/admin-orders';

type OrdersFeedCache = {
  items: AdminUnifiedCommerceItem[];
  notes: string[];
};

export default function OrdersPage() {
  const initialCached = useRef(peekAdminQuery<OrdersFeedCache>(ORDERS_FEED_KEY));
  const [items, setItems] = useState<AdminUnifiedCommerceItem[]>(initialCached.current?.items ?? []);
  const [feedNotes, setFeedNotes] = useState<string[]>(initialCached.current?.notes ?? []);
  const [loading, setLoading] = useState(!initialCached.current);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminUnifiedCommerceItem | null>(null);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'product' | 'service'>('all');
  const [pipelineFilter, setPipelineFilter] = useState<'all' | CommercePipelineStage>('all');

  const loadFeed = useCallback(async (mode: 'initial' | 'refresh' = 'initial') => {
    try {
      setError(null);
      if (mode === 'refresh' || initialCached.current) setRefreshing(true);
      const body = await adminFetchJson<{
        items?: AdminUnifiedCommerceItem[];
        notes?: string[];
        error?: string;
      }>(ORDERS_FEED_KEY, { force: mode === 'refresh' });
      const next: OrdersFeedCache = {
        items: Array.isArray(body.items) ? body.items : [],
        notes: Array.isArray(body.notes) ? body.notes : [],
      };
      setAdminQuery(ORDERS_FEED_KEY, next);
      setItems(next.items);
      setFeedNotes(next.notes);
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : 'Could not load commerce activity.');
      if (!initialCached.current) {
        setItems([]);
        setFeedNotes([]);
      }
      toast.error('Could not load orders & bookings');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadFeed(initialCached.current ? 'refresh' : 'initial');
  }, [loadFeed]);

  async function updateProductOrderStatus(orderId: string, newStatus: Order['status']) {
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (response.ok) {
        toast.success(`Order marked ${productOrderStatusLabel(newStatus)}`);
        invalidateAdminQuery(ORDERS_FEED_KEY);
        await loadFeed('refresh');
      } else {
        toast.error('Failed to update product order');
      }
    } catch (e) {
      console.error(e);
      toast.error('Failed to update product order');
    }
  }

  async function updateServiceRequestStatus(requestId: string, status: (typeof SERVICE_STATUSES)[number]) {
    try {
      const response = await fetch(`/api/admin/service-requests/${encodeURIComponent(requestId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (response.ok) {
        invalidateAdminQuery(ORDERS_FEED_KEY);
        await loadFeed('refresh');
        toast.success(`Booking marked ${status.replace(/_/g, ' ')}`);
      } else {
        const err = (await response.json().catch(() => ({}))) as { error?: string };
        toast.error(err.error || 'Failed to update booking');
      }
    } catch (e) {
      console.error(e);
      toast.error('Failed to update booking');
    }
  }

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((row) => {
      if (typeFilter !== 'all' && row.kind !== typeFilter) return false;
      if (pipelineFilter !== 'all' && row.pipeline !== pipelineFilter) return false;
      if (q.length === 0) return true;
      return (
        row.id.toLowerCase().includes(q) ||
        row.customerName.toLowerCase().includes(q) ||
        row.customerEmail.toLowerCase().includes(q) ||
        row.summary.toLowerCase().includes(q) ||
        row.subtitle.toLowerCase().includes(q) ||
        (row.kind === 'service' &&
          row.service?.request.buyerContactPhone?.toLowerCase().includes(q))
      );
    });
  }, [items, query, typeFilter, pipelineFilter]);

  const viewMetrics = useMemo(() => {
    const revenue = filteredItems.reduce((s, r) => s + (r.amountUgx ?? 0), 0);
    const products = filteredItems.filter((r) => r.kind === 'product').length;
    const services = filteredItems.filter((r) => r.kind === 'service').length;
    const pending = filteredItems.filter((r) => r.pipeline === 'pending').length;
    const inFlight = filteredItems.filter((r) => r.pipeline === 'in_flight').length;
    const done = filteredItems.filter((r) => r.pipeline === 'completed').length;
    const cancelled = filteredItems.filter((r) => r.pipeline === 'cancelled').length;
    return {
      count: filteredItems.length,
      revenue,
      products,
      services,
      pending,
      inFlight,
      done,
      cancelled,
    };
  }, [filteredItems]);

  const loadedCounts = useMemo(() => {
    const products = items.filter((r) => r.kind === 'product').length;
    const services = items.filter((r) => r.kind === 'service').length;
    return { products, services, total: items.length };
  }, [items]);

  const typeCounts = useMemo(
    () => ({
      all: items.length,
      product: loadedCounts.products,
      service: loadedCounts.services,
    }),
    [items.length, loadedCounts.products, loadedCounts.services],
  );

  const stageCounts = useMemo(() => {
    const scoped = items.filter((row) => typeFilter === 'all' || row.kind === typeFilter);
    return {
      all: scoped.length,
      pending: scoped.filter((row) => row.pipeline === 'pending').length,
      in_flight: scoped.filter((row) => row.pipeline === 'in_flight').length,
      completed: scoped.filter((row) => row.pipeline === 'completed').length,
      cancelled: scoped.filter((row) => row.pipeline === 'cancelled').length,
    };
  }, [items, typeFilter]);

  useEffect(() => {
    setSelected((prev) => {
      if (!prev) return prev;
      const still = items.find((r) => r.kind === prev.kind && r.id === prev.id);
      return still ?? null;
    });
  }, [items]);

  if (loading) {
    return <AdminPageSkeleton />;
  }

  const activityDescription =
    viewMetrics.count === loadedCounts.total
      ? `${viewMetrics.count} rows · newest first`
      : `${viewMetrics.count} of ${loadedCounts.total} rows`;

  return (
    <AdminPage>
      <AdminPageHeader
        title="Orders"
        description="Select a row for details."
        actions={
          <>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline" size="sm" disabled={items.length === 0}>
                  <Download className="h-4 w-4" aria-hidden />
                  Download
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onSelect={() => exportOrders(items, 'all')}>
                  All orders
                  <span className="ml-auto tabular-nums text-muted-foreground">{items.length}</span>
                </DropdownMenuItem>
                {filteredItems.length !== items.length ? (
                  <DropdownMenuItem
                    disabled={filteredItems.length === 0}
                    onSelect={() => exportOrders(filteredItems, 'view')}
                  >
                    This view
                    <span className="ml-auto tabular-nums text-muted-foreground">{filteredItems.length}</span>
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem disabled={!selected} onSelect={() => selected && exportOrders([selected], 'order')}>
                  Selected order
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={refreshing}
              onClick={() => void loadFeed('refresh')}
            >
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} aria-hidden />
              Refresh
            </Button>
          </>
        }
      />

      {error ? <AdminError title="Could not load activity" description={error} /> : null}

      {feedNotes.length > 0 ? (
        <details className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
          <summary className="cursor-pointer list-none text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
            Partial data ({feedNotes.length} note{feedNotes.length === 1 ? '' : 's'})
            <span className="ml-2 text-xs font-normal text-muted-foreground">expand</span>
          </summary>
          <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-muted-foreground">
            {feedNotes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </details>
      ) : null}

      <AdminKpiGrid>
        <AnalyticsMetricCard
          label="In the queue"
          value={String(loadedCounts.total)}
          sub={`${loadedCounts.products} product · ${loadedCounts.services} service`}
          icon={Package}
        />
        <AnalyticsMetricCard
          label="Matching view"
          value={String(viewMetrics.count)}
          sub="Filtered"
          icon={Search}
        />
        <AnalyticsMetricCard
          label="Amount in view"
          value={formatUgx(viewMetrics.revenue)}
          sub="In filter"
          icon={CheckCircle2}
        />
        <AnalyticsMetricCard
          label="Needs attention"
          value={String(viewMetrics.pending + viewMetrics.inFlight)}
          sub={`${viewMetrics.pending} pending · ${viewMetrics.inFlight} in progress`}
          icon={Clock3}
        />
      </AdminKpiGrid>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <AdminSection
          className="xl:col-span-8"
          title="Activity"
          description={activityDescription}
          flush
          contentClassName="p-0"
        >
          <div className="space-y-4 border-b border-border px-4 py-4 sm:px-5">
            <AdminToolbar>
              <div className="relative w-full sm:max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="commerce-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search id, customer, booking, phone…"
                  className="h-9 pl-9"
                />
              </div>
            </AdminToolbar>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <AdminFilterChips
                size="sm"
                value={typeFilter}
                onChange={(v) => setTypeFilter(v as typeof typeFilter)}
                options={TYPE_OPTIONS.map((option) => ({
                  value: option.value,
                  label: option.label,
                  count: typeCounts[option.value],
                }))}
              />
              <AdminFilterChips
                size="sm"
                value={pipelineFilter}
                onChange={(v) => setPipelineFilter(v as typeof pipelineFilter)}
                options={PIPELINE_OPTIONS.map((option) => ({
                  value: option.value,
                  label: option.label,
                  count: stageCounts[option.value],
                }))}
              />
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <AdminEmpty
              title="Nothing matches"
              description="Widen filters or refresh."
              icon={Package}
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setQuery('');
                    setTypeFilter('all');
                    setPipelineFilter('all');
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <>
              <div className="divide-y divide-border md:hidden">
                {filteredItems.map((row) => (
                  <CommerceMobileRow
                    key={`${row.kind}-${row.id}`}
                    row={row}
                    selected={selected?.kind === row.kind && selected?.id === row.id}
                    onSelect={() => setSelected(row)}
                    onDownload={() => exportOrders([row], 'order')}
                  />
                ))}
              </div>
              <div className="hidden max-h-[min(70vh,44rem)] overflow-auto md:block">
                <Table>
                <TableHeader className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm">
                  <TableRow className="border-border/70 hover:bg-transparent">
                    <TableHead className="w-[92px] pl-4 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Type
                    </TableHead>
                    <TableHead className="min-w-[180px] text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Summary
                    </TableHead>
                    <TableHead className="min-w-[120px] text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Customer
                    </TableHead>
                    <TableHead className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      When
                    </TableHead>
                    <TableHead className="whitespace-nowrap text-right text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Amount
                    </TableHead>
                    <TableHead className="pr-4 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Status
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.map((row) => {
                    const isSelected = selected?.kind === row.kind && selected?.id === row.id;
                    return (
                      <TableRow
                        key={`${row.kind}-${row.id}`}
                        tabIndex={0}
                        aria-selected={isSelected}
                        onClick={() => setSelected(row)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            setSelected(row);
                          }
                        }}
                        className={cn(
                          'cursor-pointer transition-colors hover:bg-muted/40',
                          isSelected && 'bg-muted/50',
                        )}
                      >
                        <TableCell className="pl-4 align-middle">
                          <CommerceKindLabel kind={row.kind} />
                        </TableCell>
                        <TableCell className="align-middle">
                          <p className="line-clamp-2 font-medium text-foreground">{row.summary}</p>
                          <p className="line-clamp-1 text-xs text-muted-foreground">{row.subtitle}</p>
                        </TableCell>
                        <TableCell className="align-middle">
                          <p className="truncate font-medium text-foreground" title={row.customerName}>
                            {row.customerName}
                          </p>
                          <p className="truncate text-xs text-muted-foreground" title={row.customerEmail}>
                            {row.customerEmail}
                          </p>
                        </TableCell>
                        <TableCell className="align-middle text-xs tabular-nums text-muted-foreground">
                          {format(parseOrderDate(row.sortAt), 'MMM d · HH:mm')}
                        </TableCell>
                        <TableCell className="align-middle text-right">
                          {row.amountUgx != null ? (
                            <span className="whitespace-nowrap text-sm font-medium tabular-nums text-foreground">
                              {formatUgx(row.amountUgx)}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="pr-3 align-middle">
                          <div className="flex items-center justify-between gap-1">
                            <AdminStatusBadge
                              domain="order"
                              status={row.statusKey}
                              label={orderStatusLabel(row)}
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
                              aria-label={`Download ${row.customerName}`}
                              onClick={(event) => {
                                event.stopPropagation();
                                exportOrders([row], 'order');
                              }}
                            >
                              <Download className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              </div>
            </>
          )}
        </AdminSection>

        <AdminSection className="relative h-fit xl:sticky xl:top-20 xl:col-span-4" flush contentClassName="p-0">
          {!selected ? (
            <AdminEmpty
              title="Select a row"
              description="Order or booking details."
              icon={Eye}
              className="py-16"
            />
          ) : selected.kind === 'product' && selected.productOrder ? (
            <ProductDetailPanel
              order={selected.productOrder}
              onClose={() => setSelected(null)}
              onDownload={() => exportOrders([selected], 'order')}
              onStatusChange={(s) => void updateProductOrderStatus(selected.id, s)}
            />
          ) : selected.kind === 'service' && selected.service ? (
            <ServiceDetailPanel
              request={selected.service.request}
              payments={selected.service.payments}
              onClose={() => setSelected(null)}
              onDownload={() => exportOrders([selected], 'order')}
              onStatusChange={(s) => void updateServiceRequestStatus(selected.id, s)}
            />
          ) : (
            <div className="p-6 text-sm text-muted-foreground">Detail unavailable.</div>
          )}
        </AdminSection>
      </div>
    </AdminPage>
  );
}

function CommerceKindLabel({ kind }: { kind: 'product' | 'service' }) {
  if (kind === 'product') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-foreground">
        <ShoppingCart className="h-3 w-3" aria-hidden />
        Product
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-foreground">
      <Wrench className="h-3 w-3" aria-hidden />
      Service
    </span>
  );
}

function CommerceMobileRow({
  row,
  selected,
  onSelect,
  onDownload,
}: {
  row: AdminUnifiedCommerceItem;
  selected: boolean;
  onSelect: () => void;
  onDownload: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        'flex w-full cursor-pointer items-start gap-1 px-2 py-2 text-left transition-colors hover:bg-muted/40',
        selected && 'bg-muted/50',
      )}
    >
      <div className="min-w-0 flex-1 rounded-xl px-2 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <CommerceKindLabel kind={row.kind} />
          <AdminStatusBadge domain="order" status={row.statusKey} label={orderStatusLabel(row)} />
        </div>
        <p className="mt-2 line-clamp-2 text-sm font-medium text-foreground">{row.summary}</p>
        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{row.customerName}</p>
        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="text-xs tabular-nums text-muted-foreground">
            {format(parseOrderDate(row.sortAt), 'MMM d · HH:mm')}
          </span>
          {row.amountUgx != null ? (
            <span className="font-medium tabular-nums text-foreground">{formatUgx(row.amountUgx)}</span>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          )}
        </div>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="mt-1 h-8 w-8 shrink-0"
        aria-label={`Download ${row.customerName}`}
        onClick={(event) => {
          event.stopPropagation();
          onDownload();
        }}
      >
        <Download className="h-4 w-4" />
      </Button>
    </div>
  );
}

function ProductDetailPanel({
  order,
  onClose,
  onDownload,
  onStatusChange,
}: {
  order: Order;
  onClose: () => void;
  onDownload: () => void;
  onStatusChange: (s: Order['status']) => void;
}) {
  const statuses: Order['status'][] = [
    'pending_fulfillment',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
    'refunded',
  ];
  return (
    <>
      <div className="border-b border-border px-5 py-3.5 sm:px-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[14px] font-semibold tracking-tight text-foreground">Product order</h2>
              <CommerceKindLabel kind="product" />
            </div>
            <p className="mt-1 font-mono text-xs text-muted-foreground">#{order.id.slice(0, 8)}</p>
          </div>
          <div className="flex items-center gap-2">
            <AdminStatusBadge
              domain="order"
              status={order.status}
              label={productOrderStatusLabel(order.status)}
            />
            <Button type="button" variant="outline" size="sm" className="h-8" onClick={onDownload}>
              <Download className="h-3.5 w-3.5" aria-hidden />
              Download
            </Button>
            <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={onClose} aria-label="Close detail">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {format(parseOrderDate(order.createdAt), 'MMM d, yyyy · HH:mm')}
        </p>
      </div>
      <div className="space-y-5 px-5 py-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Customer</p>
          <p className="mt-1.5 text-sm font-medium text-foreground">{order.customerName}</p>
          <p className="text-sm text-muted-foreground">{order.customerEmail}</p>
        </div>
        {order.shippingAddress ? (
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Ship to
            </p>
            <p className="flex gap-2 text-sm leading-relaxed text-foreground">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              <span>{order.shippingAddress}</span>
            </p>
          </div>
        ) : null}
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Items</p>
          <ScrollArea className="h-[min(12rem,40vh)] rounded-lg border border-border/60 bg-muted/20 pr-3">
            <ul className="space-y-2.5 p-3">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">
                    {item.productName} <span className="text-foreground/80">×{item.quantity}</span>
                  </span>
                  <span className="shrink-0 font-medium tabular-nums text-foreground">
                    {formatUgx(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          </ScrollArea>
        </div>
        <Separator />
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-medium tabular-nums text-foreground">{formatUgx(order.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Tax</span>
            <span className="font-medium tabular-nums text-foreground">{formatUgx(order.tax)}</span>
          </div>
          <div className="flex justify-between border-t border-border/60 pt-2 text-base font-semibold">
            <span className="text-foreground">Total</span>
            <span className="tabular-nums text-foreground">{formatUgx(order.total)}</span>
          </div>
        </div>
        <Separator />
        <div>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Fulfillment status
          </p>
          <div className="grid grid-cols-2 gap-2">
            {statuses.map((status) => {
              const active =
                order.status === status ||
                (status === 'pending_fulfillment' &&
                  (order.status === 'pending' || order.status === 'pending_fulfillment'));
              const label = productOrderStatusLabel(status);
              return (
                <Button
                  key={status}
                  type="button"
                  variant={active ? 'secondary' : 'outline'}
                  size="sm"
                  disabled={active}
                  className="h-9 text-xs font-medium"
                  onClick={() => onStatusChange(status)}
                >
                  {label}
                </Button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

function ServiceDetailPanel({
  request,
  payments,
  onClose,
  onDownload,
  onStatusChange,
}: {
  request: import('@/lib/supabase/buyer-services-repo').BuyerServiceRequest;
  payments: import('@/lib/admin-commerce-feed').ServicePaymentSummary[];
  onClose: () => void;
  onDownload: () => void;
  onStatusChange: (s: (typeof SERVICE_STATUSES)[number]) => void;
}) {
  return (
    <>
      <div className="border-b border-border px-5 py-3.5 sm:px-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[14px] font-semibold tracking-tight text-foreground">Service booking</h2>
              <CommerceKindLabel kind="service" />
            </div>
            <p className="mt-1 font-mono text-xs text-muted-foreground">#{request.id.slice(0, 8)}</p>
          </div>
          <div className="flex items-center gap-2">
            <AdminStatusBadge
              domain="order"
              status={request.status}
              label={serviceStatusLabel(request.status)}
            />
            <Button type="button" variant="outline" size="sm" className="h-8" onClick={onDownload}>
              <Download className="h-3.5 w-3.5" aria-hidden />
              Download
            </Button>
            <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={onClose} aria-label="Close detail">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {format(parseOrderDate(request.createdAt), 'MMM d, yyyy · HH:mm')}
        </p>
      </div>
      <div className="space-y-5 px-5 py-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Service</p>
          <p className="mt-1.5 text-sm font-medium text-foreground">{request.service}</p>
          <p className="text-sm text-muted-foreground">{request.category}</p>
        </div>
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Location</p>
          <p className="flex gap-2 text-sm leading-relaxed text-foreground">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            <span>{request.location}</span>
          </p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Buyer contact</p>
          <p className="mt-1.5 text-sm font-medium text-foreground">{request.buyerContactName}</p>
          <p className="text-sm text-muted-foreground">{request.buyerContactPhone}</p>
        </div>
        {request.providerId ? (
          <p className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Provider</span> ·{' '}
            <span className="font-mono">{request.providerId}</span>
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">No provider assigned yet.</p>
        )}
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Payments ({payments.length})
          </p>
          {payments.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border/80 bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
              No payments linked yet — amount may appear after checkout completes.
            </p>
          ) : (
            <ScrollArea className="max-h-40 rounded-lg border border-border bg-muted/20">
              <ul className="divide-y divide-border p-2 text-sm">
                {payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="font-mono text-[11px] text-muted-foreground">{p.id.slice(0, 8)}</span>
                    <span className="font-medium tabular-nums text-foreground">{formatUgx(p.amountUgx)}</span>
                    <AdminStatusBadge domain="payment" status={p.status} />
                  </li>
                ))}
              </ul>
            </ScrollArea>
          )}
        </div>
        <Separator />
        <div>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Booking status
          </p>
          <div className="grid grid-cols-2 gap-2">
            {SERVICE_STATUSES.map((status) => {
              const active = request.status === status;
              const label = serviceStatusLabel(status);
              return (
                <Button
                  key={status}
                  type="button"
                  variant={active ? 'secondary' : 'outline'}
                  size="sm"
                  disabled={active}
                  className="h-9 text-xs font-medium"
                  onClick={() => onStatusChange(status)}
                >
                  {label}
                </Button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
