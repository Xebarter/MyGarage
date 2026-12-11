'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdminEmpty,
  AdminError,
  AdminFilterChips,
  AdminKpi,
  AdminKpiGrid,
  AdminPage,
  AdminPageHeader,
  AdminPageSkeleton,
  AdminSection,
  AdminToolbar,
} from '@/components/admin/ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatUgxAmount } from '@/lib/format-service-price';
import { userServiceCategories } from '@/lib/services-catalog';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  adminFetchJson,
  peekAdminQuery,
  setAdminQuery,
} from '@/lib/admin/admin-query-cache';
import {
  Banknote,
  Check,
  ChevronDown,
  Filter,
  Layers,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Tag,
} from 'lucide-react';

type PriceRow = {
  categoryId: string;
  categoryTitle: string;
  serviceName: string;
  priceUgx: number;
  isCustom: boolean;
  updatedAt: string | null;
};

type StatusFilter = 'all' | 'unsaved' | 'custom' | 'default';

function rowKey(categoryId: string, serviceName: string) {
  return `${categoryId}::${serviceName}`;
}

function catalogDefaultPrice(categoryId: string, serviceName: string): number | null {
  const cat = userServiceCategories.find((c) => c.id === categoryId);
  const service = cat?.services.find((s) => s.name === serviceName);
  return typeof service?.defaultPriceUgx === 'number' ? service.defaultPriceUgx : null;
}

function categoryPriority(categoryId: string): 'urgent' | 'common' | 'optional' {
  return userServiceCategories.find((c) => c.id === categoryId)?.priority ?? 'common';
}

function parseAmount(raw: string): number | null {
  const n = Number(String(raw).replace(/[^\d.]/g, ''));
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n);
}

function formatAmountInput(raw: string): string {
  const digits = String(raw).replace(/\D/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('en-UG');
}

const STATUS_CHIP_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All rates' },
  { value: 'unsaved', label: 'Unsaved' },
  { value: 'custom', label: 'Custom' },
  { value: 'default', label: 'Defaults' },
];

const PRICING_CACHE_KEY = '/api/admin/service-pricing';

const PRIORITY_STYLE = {
  urgent: {
    accent: 'border-l-[color-mix(in_oklch,var(--admin-coral)_70%,transparent)]',
    well: 'bg-[color-mix(in_oklch,var(--admin-coral)_18%,white)] text-[oklch(0.42_0.14_30)]',
    badge:
      'border-[color-mix(in_oklch,var(--admin-coral)_35%,transparent)] bg-[color-mix(in_oklch,var(--admin-coral)_14%,white)] text-[oklch(0.42_0.14_30)]',
    label: 'Urgent',
  },
  common: {
    accent: 'border-l-[color-mix(in_oklch,var(--admin-turquoise)_70%,transparent)]',
    well: 'bg-[color-mix(in_oklch,var(--admin-turquoise)_18%,white)] text-[oklch(0.36_0.1_210)]',
    badge:
      'border-[color-mix(in_oklch,var(--admin-turquoise)_35%,transparent)] bg-[color-mix(in_oklch,var(--admin-turquoise)_14%,white)] text-[oklch(0.36_0.1_210)]',
    label: 'Common',
  },
  optional: {
    accent: 'border-l-[color-mix(in_oklch,var(--admin-lavender)_70%,transparent)]',
    well: 'bg-[color-mix(in_oklch,var(--admin-lavender)_18%,white)] text-[oklch(0.38_0.1_300)]',
    badge:
      'border-[color-mix(in_oklch,var(--admin-lavender)_35%,transparent)] bg-[color-mix(in_oklch,var(--admin-lavender)_14%,white)] text-[oklch(0.38_0.1_300)]',
    label: 'Optional',
  },
} as const;

export default function AdminPricingPage() {
  const initialCached = useRef(peekAdminQuery<{ prices: PriceRow[] }>(PRICING_CACHE_KEY));
  const [rows, setRows] = useState<PriceRow[]>(initialCached.current?.prices ?? []);
  const [drafts, setDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      (initialCached.current?.prices ?? []).map((row) => [
        rowKey(row.categoryId, row.serviceName),
        String(row.priceUgx),
      ]),
    ),
  );
  const [loading, setLoading] = useState(!initialCached.current);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  const applyRows = useCallback((next: PriceRow[]) => {
    setRows(next);
    setDrafts(Object.fromEntries(next.map((row) => [rowKey(row.categoryId, row.serviceName), String(row.priceUgx)])));
  }, []);

  const load = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      try {
        setError(null);
        if (mode === 'refresh' || initialCached.current) setRefreshing(true);
        const json = await adminFetchJson<{ prices?: PriceRow[]; error?: string }>(PRICING_CACHE_KEY, {
          force: mode === 'refresh',
        });
        const prices = json.prices ?? [];
        setAdminQuery(PRICING_CACHE_KEY, { prices });
        applyRows(prices);
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Failed to load pricing';
        setError(message);
        toast.error(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [applyRows],
  );

  useEffect(() => {
    void load(initialCached.current ? 'refresh' : 'initial');
  }, [load]);

  const dirtyKeys = useMemo(() => {
    const dirty = new Set<string>();
    for (const row of rows) {
      const key = rowKey(row.categoryId, row.serviceName);
      const next = parseAmount(drafts[key] ?? '');
      if (next === null || next !== row.priceUgx) dirty.add(key);
    }
    return dirty;
  }, [drafts, rows]);

  const invalidKeys = useMemo(() => {
    const invalid = new Set<string>();
    for (const row of rows) {
      const key = rowKey(row.categoryId, row.serviceName);
      if (parseAmount(drafts[key] ?? '') === null) invalid.add(key);
    }
    return invalid;
  }, [drafts, rows]);

  const save = useCallback(async () => {
    const payload = rows
      .map((row) => {
        const key = rowKey(row.categoryId, row.serviceName);
        if (!dirtyKeys.has(key)) return null;
        const priceUgx = parseAmount(drafts[key] ?? '');
        if (priceUgx === null) return null;
        return { categoryId: row.categoryId, serviceName: row.serviceName, priceUgx };
      })
      .filter((row): row is { categoryId: string; serviceName: string; priceUgx: number } => Boolean(row));

    if (payload.length === 0) {
      toast.error(invalidKeys.size > 0 ? 'Enter a valid amount for each edited service.' : 'No changes to save.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/service-pricing', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prices: payload }),
      });
      const json = (await res.json()) as { prices?: PriceRow[]; error?: string };
      if (!res.ok) throw new Error(json.error || 'Failed to save prices');
      const prices = json.prices ?? rows;
      setAdminQuery(PRICING_CACHE_KEY, { prices });
      applyRows(prices);
      toast.success(
        payload.length === 1 ? '1 service price saved' : `${payload.length} service prices saved`,
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save prices');
    } finally {
      setSaving(false);
    }
  }, [applyRows, drafts, dirtyKeys, invalidKeys.size, rows]);

  useEffect(() => {
    if (dirtyKeys.size === 0) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirtyKeys.size]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 's') return;
      event.preventDefault();
      if (dirtyKeys.size > 0 && !saving) void save();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dirtyKeys.size, save, saving]);

  const stats = useMemo(() => {
    const custom = rows.filter((row) => row.isCustom).length;
    const catalogValue = rows.reduce((sum, row) => sum + (Number.isFinite(row.priceUgx) ? row.priceUgx : 0), 0);
    return {
      total: rows.length,
      custom,
      defaults: rows.length - custom,
      catalogValue,
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      const key = rowKey(row.categoryId, row.serviceName);
      const matchesQuery =
        q.length === 0 ||
        row.serviceName.toLowerCase().includes(q) ||
        row.categoryTitle.toLowerCase().includes(q);
      const matchesCategory = categoryFilter === 'all' || row.categoryId === categoryFilter;
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'unsaved' && dirtyKeys.has(key)) ||
        (statusFilter === 'custom' && row.isCustom) ||
        (statusFilter === 'default' && !row.isCustom);
      return matchesQuery && matchesCategory && matchesStatus;
    });
  }, [categoryFilter, dirtyKeys, query, rows, statusFilter]);

  const grouped = useMemo(() => {
    const byId = new Map<string, PriceRow[]>();
    for (const row of filteredRows) {
      const list = byId.get(row.categoryId) ?? [];
      list.push(row);
      byId.set(row.categoryId, list);
    }

    const order =
      categoryFilter === 'all' ? userServiceCategories.map((c) => c.id) : [categoryFilter];

    return order
      .filter((id) => byId.has(id))
      .map((id) => {
        const cat = userServiceCategories.find((c) => c.id === id);
        const list = byId.get(id)!;
        const amounts = list
          .map((row) => parseAmount(drafts[rowKey(row.categoryId, row.serviceName)] ?? '') ?? row.priceUgx)
          .filter((n) => Number.isFinite(n));
        return {
          id,
          title: cat?.title ?? list[0]?.categoryTitle ?? id,
          priority: cat?.priority ?? categoryPriority(id),
          rows: list,
          dirtyCount: list.filter((row) => dirtyKeys.has(rowKey(row.categoryId, row.serviceName))).length,
          min: amounts.length ? Math.min(...amounts) : 0,
          max: amounts.length ? Math.max(...amounts) : 0,
        };
      });
  }, [categoryFilter, dirtyKeys, drafts, filteredRows]);

  function discardAll() {
    applyRows(rows);
    toast.message('Unsaved price changes discarded');
  }

  function discardRow(row: PriceRow) {
    const key = rowKey(row.categoryId, row.serviceName);
    setDrafts((prev) => ({ ...prev, [key]: String(row.priceUgx) }));
  }

  function resetToCatalogDefault(row: PriceRow) {
    const fallback = catalogDefaultPrice(row.categoryId, row.serviceName);
    if (fallback === null) return;
    setDrafts((prev) => ({ ...prev, [rowKey(row.categoryId, row.serviceName)]: String(fallback) }));
  }

  async function handleRefresh() {
    if (dirtyKeys.size > 0) {
      const proceed = window.confirm('You have unsaved price changes. Refresh and discard them?');
      if (!proceed) return;
    }
    await load('refresh');
  }

  if (loading) {
    return <AdminPageSkeleton />;
  }

  const unsavedKpiSub =
    dirtyKeys.size > 0
      ? invalidKeys.size > 0
        ? `${invalidKeys.size} need a valid amount`
        : 'Ready to publish to buyers'
      : 'Sum of current list prices';

  return (
    <AdminPage className={cn(dirtyKeys.size > 0 && 'pb-28 md:pb-32')}>
      <AdminPageHeader
        title="Service pricing"
        description="Booking prices · Ctrl/⌘+S."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={refreshing}
              onClick={() => void handleRefresh()}
            >
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} aria-hidden />
              Refresh
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={saving || dirtyKeys.size === 0}
              onClick={() => void save()}
            >
              <Save className="h-4 w-4" aria-hidden />
              {saving ? 'Saving…' : dirtyKeys.size > 0 ? `Save ${dirtyKeys.size}` : 'Saved'}
            </Button>
          </>
        }
      />

      <AdminKpiGrid>
        <AdminKpi
          label="Services"
          value={String(stats.total)}
          sub="Bookable"
          icon={Layers}
          tone="turquoise"
        />
        <AdminKpi
          label="In view"
          value={String(filteredRows.length)}
          sub="Filtered"
          icon={Filter}
          tone="lavender"
        />
        <AdminKpi
          label="Custom rates"
          value={String(stats.custom)}
          sub={`${stats.defaults} still on catalog defaults`}
          icon={Tag}
          tone="orange"
        />
        <AdminKpi
          label={dirtyKeys.size > 0 ? 'Unsaved' : 'Catalog value'}
          value={dirtyKeys.size > 0 ? String(dirtyKeys.size) : formatUgxAmount(stats.catalogValue)}
          sub={unsavedKpiSub}
          icon={dirtyKeys.size > 0 ? Save : Check}
          active={dirtyKeys.size > 0}
          tone={dirtyKeys.size > 0 ? 'coral' : 'mint'}
        />
      </AdminKpiGrid>

      <AdminSection title="Filter">
        {error ? (
          <AdminError
            className="mb-4"
            title="Could not load pricing"
            description={error}
            action={
              <Button type="button" size="sm" variant="outline" onClick={() => void load('refresh')}>
                Retry
              </Button>
            }
          />
        ) : null}
        <AdminToolbar className="flex-col items-stretch gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="pricing-search" className="text-xs font-medium text-muted-foreground">
                Search
              </Label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="pricing-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Service or category…"
                  className="h-9 pl-9"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground">Category</Label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {userServiceCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground">Status</Label>
            <AdminFilterChips
              options={STATUS_CHIP_OPTIONS}
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as StatusFilter)}
            />
          </div>
        </AdminToolbar>
      </AdminSection>

      {rows.length === 0 && error ? (
        <AdminSection>
          <AdminEmpty
            title="Pricing could not be loaded"
            description={error}
            icon={Banknote}
            action={
              <Button type="button" variant="outline" size="sm" onClick={() => void load('refresh')}>
                Try again
              </Button>
            }
          />
        </AdminSection>
      ) : grouped.length === 0 ? (
        <AdminSection>
          <AdminEmpty
            title="No services match these filters"
            description="Clear filters to see services."
            icon={Search}
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuery('');
                  setCategoryFilter('all');
                  setStatusFilter('all');
                }}
              >
                Reset filters
              </Button>
            }
          />
        </AdminSection>
      ) : (
        <div className="space-y-4">
          {grouped.map((group) => {
            const isCollapsed = Boolean(collapsed[group.id]);
            const priority = PRIORITY_STYLE[group.priority];
            return (
              <AdminSection
                key={group.id}
                flush
                className={cn('overflow-hidden border-l-4', priority.accent)}
              >
                <button
                  type="button"
                  className={cn(
                    'flex w-full items-center justify-between gap-3 px-4 py-4 text-left sm:px-5',
                    priority.well,
                  )}
                  onClick={() =>
                    setCollapsed((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
                  }
                  aria-expanded={!isCollapsed}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
                        {group.title}
                      </h2>
                      <Badge variant="outline" className={priority.badge}>
                        {priority.label}
                      </Badge>
                      {group.dirtyCount > 0 ? (
                        <Badge className="border-[color-mix(in_oklch,var(--admin-coral)_35%,transparent)] bg-[color-mix(in_oklch,var(--admin-coral)_14%,white)] text-[oklch(0.42_0.14_30)]">
                          {group.dirtyCount} unsaved
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {group.rows.length} {group.rows.length === 1 ? 'service' : 'services'}
                      {' · '}
                      {group.min === group.max
                        ? formatUgxAmount(group.min)
                        : `${formatUgxAmount(group.min)} – ${formatUgxAmount(group.max)}`}
                    </p>
                  </div>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 shrink-0 text-muted-foreground transition-transform',
                      isCollapsed && '-rotate-90',
                    )}
                    aria-hidden
                  />
                </button>
                {!isCollapsed ? (
                  <div className="border-t border-border/60">
                    <div className="hidden grid-cols-[minmax(0,1.5fr)_11rem_minmax(12rem,16rem)_7.5rem] gap-3 border-b border-border/50 bg-[color-mix(in_oklch,var(--admin-mint)_8%,white)] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground lg:grid">
                      <span>Service</span>
                      <span>Buyer sees</span>
                      <span>List price</span>
                      <span className="text-right">Status</span>
                    </div>
                    <ul className="divide-y divide-border/60">
                      {group.rows.map((row) => {
                        const key = rowKey(row.categoryId, row.serviceName);
                        const draft = drafts[key] ?? String(row.priceUgx);
                        const parsed = parseAmount(draft);
                        const dirty = dirtyKeys.has(key);
                        const invalid = invalidKeys.has(key);
                        const catalogDefault = catalogDefaultPrice(row.categoryId, row.serviceName);
                        const differsFromCatalog =
                          catalogDefault !== null && (parsed ?? row.priceUgx) !== catalogDefault;
                        return (
                          <li
                            key={key}
                            className={cn(
                              'grid gap-3 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,1.5fr)_11rem_minmax(12rem,16rem)_7.5rem] lg:items-center',
                              dirty &&
                                !invalid &&
                                'bg-[color-mix(in_oklch,var(--admin-coral)_7%,white)]',
                              invalid && 'bg-destructive/[0.05]',
                            )}
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium leading-snug text-foreground">
                                {row.serviceName}
                              </p>
                              <p className="mt-0.5 text-xs text-muted-foreground lg:hidden">
                                {row.categoryTitle}
                              </p>
                            </div>
                            <div className="min-w-0">
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground lg:hidden">
                                Buyer sees
                              </p>
                              <p
                                className={cn(
                                  'text-sm font-semibold tabular-nums tracking-tight',
                                  invalid
                                    ? 'text-destructive'
                                    : dirty
                                      ? 'text-[oklch(0.42_0.14_30)]'
                                      : 'text-[var(--admin-navy)]',
                                )}
                              >
                                {parsed === null ? 'Enter an amount' : formatUgxAmount(parsed)}
                              </p>
                            </div>
                            <div className="space-y-1.5">
                              <Label
                                htmlFor={`price-${key}`}
                                className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground lg:sr-only"
                              >
                                List price
                              </Label>
                              <div className="relative">
                                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                                  UGX
                                </span>
                                <Input
                                  id={`price-${key}`}
                                  inputMode="numeric"
                                  value={focusedKey === key ? draft : formatAmountInput(draft)}
                                  aria-invalid={invalid}
                                  className={cn(
                                    'h-10 border-border/80 bg-background/90 pl-12 pr-3 text-right font-medium tabular-nums',
                                    invalid && 'border-destructive/50 focus-visible:ring-destructive/30',
                                    dirty &&
                                      !invalid &&
                                      'border-[color-mix(in_oklch,var(--admin-coral)_45%,transparent)] focus-visible:ring-[color-mix(in_oklch,var(--admin-coral)_30%,transparent)]',
                                  )}
                                  onFocus={() => setFocusedKey(key)}
                                  onBlur={() => setFocusedKey(null)}
                                  onChange={(e) =>
                                    setDrafts((prev) => ({
                                      ...prev,
                                      [key]: e.target.value.replace(/\D/g, ''),
                                    }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      if (dirtyKeys.size > 0) void save();
                                    }
                                  }}
                                />
                              </div>
                            </div>
                            <div className="flex items-center justify-between gap-2 lg:justify-end">
                              <div className="flex min-w-0 flex-col items-start gap-1 lg:items-end">
                                {invalid ? (
                                  <Badge variant="destructive">Invalid</Badge>
                                ) : dirty ? (
                                  <Badge className="border-[color-mix(in_oklch,var(--admin-coral)_35%,transparent)] bg-[color-mix(in_oklch,var(--admin-coral)_14%,white)] text-[oklch(0.42_0.14_30)]">
                                    Unsaved
                                  </Badge>
                                ) : row.isCustom ? (
                                  <Badge className="border-[color-mix(in_oklch,var(--admin-orange)_35%,transparent)] bg-[color-mix(in_oklch,var(--admin-orange)_14%,white)] text-[oklch(0.42_0.12_55)]">
                                    Custom
                                  </Badge>
                                ) : (
                                  <Badge className="border-[color-mix(in_oklch,var(--admin-mint)_40%,transparent)] bg-[color-mix(in_oklch,var(--admin-mint)_14%,white)] text-[oklch(0.38_0.1_170)]">
                                    Default
                                  </Badge>
                                )}
                                <div className="flex items-center gap-2">
                                  {dirty ? (
                                    <button
                                      type="button"
                                      className="text-[11px] font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                                      onClick={() => discardRow(row)}
                                    >
                                      Discard
                                    </button>
                                  ) : null}
                                  {differsFromCatalog ? (
                                    <button
                                      type="button"
                                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[oklch(0.38_0.1_170)] underline-offset-2 hover:underline"
                                      onClick={() => resetToCatalogDefault(row)}
                                    >
                                      <RotateCcw className="h-3 w-3" aria-hidden />
                                      Default
                                    </button>
                                  ) : null}
                                </div>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}
              </AdminSection>
            );
          })}
        </div>
      )}

      {dirtyKeys.size > 0 ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 px-4 md:left-[16.5rem] md:px-8">
          <div className="pointer-events-auto mx-auto flex max-w-[1400px] flex-col gap-3 rounded-2xl border border-[color-mix(in_oklch,var(--admin-coral)_35%,transparent)] bg-[color-mix(in_oklch,var(--admin-coral)_10%,white)] px-4 py-3 shadow-[var(--admin-shadow-md)] backdrop-blur sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-[oklch(0.42_0.14_30)]">
                {dirtyKeys.size} unsaved {dirtyKeys.size === 1 ? 'change' : 'changes'}
              </p>
              <p className="text-xs text-muted-foreground">
                {invalidKeys.size > 0
                  ? `${invalidKeys.size} ${invalidKeys.size === 1 ? 'row needs' : 'rows need'} a valid amount before save.`
                  : 'Buyers will see the new amounts as soon as you save.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={discardAll}>
                Discard all
              </Button>
              <Button type="button" size="sm" disabled={saving} onClick={() => void save()}>
                <Save className="h-4 w-4" aria-hidden />
                {saving ? 'Saving…' : 'Save prices'}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminPage>
  );
}
