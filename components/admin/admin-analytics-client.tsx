'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { format, formatDistanceToNow, parseISO } from 'date-fns';
import type { AdminComprehensiveAnalytics } from '@/lib/admin-comprehensive-analytics';
import { buildAdminAnalyticsCsv } from '@/lib/admin-analytics-export';
import { AdminAnalyticsPrintReport } from '@/components/admin/admin-analytics-print-report';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { RangeSelector } from '@/components/analytics/range-selector';
import {
  ANALYTICS_CHART_COLORS,
  AnalyticsMetricCard,
  AnalyticsPageSkeleton,
  AnalyticsSectionCard,
  analyticsStatTileClass,
} from '@/components/admin/admin-analytics-ui';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock,
  CreditCard,
  DollarSign,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Filter,
  Globe,
  Info,
  Landmark,
  LayoutDashboard,
  Lightbulb,
  LineChart as LineChartIcon,
  Mail,
  Copy,
  Layers2,
  Megaphone,
  Package,
  Palette,
  Percent,
  PieChart as PieChartIconLucide,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShoppingCart,
  Star,
  Store,
  Tag,
  Ticket,
  Timer,
  TrendingDown,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
  Wrench,
  XCircle,
} from 'lucide-react';

const COLORS = ANALYTICS_CHART_COLORS;

const analyticsSoftCardClass =
  'rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)]';
const analyticsSoftCardHoverClass =
  'rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)] transition-all duration-200 hover:shadow-[var(--admin-shadow-md)]';
const analyticsSoftMutedStripClass = 'rounded-2xl border border-border/70 bg-muted/30';
const analyticsIconWellMutedClass = 'rounded-xl bg-muted text-muted-foreground';
const analyticsIconWellPrimaryClass = 'rounded-xl bg-primary/12 text-primary';
const analyticsIconWellLavenderClass =
  'rounded-xl bg-[color-mix(in_oklch,var(--admin-lavender)_28%,white)] text-[oklch(0.42_0.08_300)]';
const analyticsIconWellCoralClass =
  'rounded-xl bg-[color-mix(in_oklch,var(--admin-coral)_28%,white)] text-[oklch(0.45_0.12_30)]';
const analyticsIconWellMintClass =
  'rounded-xl bg-[color-mix(in_oklch,var(--admin-mint)_28%,white)] text-[oklch(0.42_0.08_170)]';
const analyticsBriefingCardClass =
  'flex min-w-0 flex-1 gap-4 rounded-2xl border border-border/70 bg-card p-5 shadow-[var(--admin-shadow-sm)]';

function formatUgx(n: number) {
  return `UGX ${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

function buildQuery(params: Record<string, string | undefined>) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v) q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : '';
}

const SectionCard = AnalyticsSectionCard;

type AnalyticsTabValue =
  | 'overview'
  | 'sales'
  | 'inventory'
  | 'services'
  | 'customers'
  | 'vendors'
  | 'orders'
  | 'marketing'
  | 'finance'
  | 'operations'
  | 'predictive'
  | 'reports'
  | 'visuals'
  | 'alerts';

type AnalyticsGroupId = 'overview' | 'commerce' | 'people' | 'money' | 'health' | 'tools';

const ANALYTICS_GROUPS: {
  id: AnalyticsGroupId;
  label: string;
  icon: typeof LayoutDashboard;
  tabs: { value: AnalyticsTabValue; label: string }[];
  /** Solid selected-state colors (no gradients). */
  activeClass: string;
  iconClass: string;
}[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: LayoutDashboard,
    tabs: [{ value: 'overview', label: 'Overview' }],
    activeClass: 'bg-primary/12 text-primary shadow-[var(--admin-shadow-sm)]',
    iconClass: 'text-primary',
  },
  {
    id: 'commerce',
    label: 'Commerce',
    icon: ShoppingCart,
    tabs: [
      { value: 'sales', label: 'Sales' },
      { value: 'orders', label: 'Orders' },
      { value: 'inventory', label: 'Inventory' },
    ],
    activeClass:
      'bg-[color-mix(in_oklch,var(--admin-turquoise)_22%,white)] text-[oklch(0.36_0.1_210)] shadow-[var(--admin-shadow-sm)]',
    iconClass: 'text-[oklch(0.42_0.1_210)]',
  },
  {
    id: 'people',
    label: 'People',
    icon: Users,
    tabs: [
      { value: 'customers', label: 'Customers' },
      { value: 'vendors', label: 'Vendors' },
      { value: 'services', label: 'Services' },
    ],
    activeClass:
      'bg-[color-mix(in_oklch,var(--admin-lavender)_22%,white)] text-[oklch(0.38_0.1_300)] shadow-[var(--admin-shadow-sm)]',
    iconClass: 'text-[oklch(0.42_0.1_300)]',
  },
  {
    id: 'money',
    label: 'Money',
    icon: Landmark,
    tabs: [
      { value: 'finance', label: 'Finance' },
      { value: 'marketing', label: 'Marketing' },
    ],
    activeClass:
      'bg-[color-mix(in_oklch,var(--admin-orange)_22%,white)] text-[oklch(0.4_0.12_55)] shadow-[var(--admin-shadow-sm)]',
    iconClass: 'text-[oklch(0.45_0.12_55)]',
  },
  {
    id: 'health',
    label: 'Health',
    icon: Activity,
    tabs: [
      { value: 'operations', label: 'Ops' },
      { value: 'alerts', label: 'Alerts' },
      { value: 'predictive', label: 'Insights' },
    ],
    activeClass:
      'bg-[color-mix(in_oklch,var(--admin-coral)_20%,white)] text-[oklch(0.42_0.14_30)] shadow-[var(--admin-shadow-sm)]',
    iconClass: 'text-[oklch(0.48_0.14_30)]',
  },
  {
    id: 'tools',
    label: 'Tools',
    icon: FileSpreadsheet,
    tabs: [
      { value: 'reports', label: 'Reports' },
      { value: 'visuals', label: 'Visuals' },
    ],
    activeClass:
      'bg-[color-mix(in_oklch,var(--admin-mint)_22%,white)] text-[oklch(0.36_0.1_170)] shadow-[var(--admin-shadow-sm)]',
    iconClass: 'text-[oklch(0.4_0.1_170)]',
  },
];

const TAB_TO_GROUP: Record<AnalyticsTabValue, AnalyticsGroupId> = {
  overview: 'overview',
  sales: 'commerce',
  orders: 'commerce',
  inventory: 'commerce',
  customers: 'people',
  vendors: 'people',
  services: 'people',
  finance: 'money',
  marketing: 'money',
  operations: 'health',
  alerts: 'health',
  predictive: 'health',
  reports: 'tools',
  visuals: 'tools',
};

function InventorySkuTable({
  rows,
  maxUnits,
  empty,
  barClassName,
}: {
  rows: { id: string; name: string; units: number; revenue: number }[];
  maxUnits: number;
  empty: string;
  barClassName: string;
}) {
  const totalUnits = rows.reduce((s, r) => s + r.units, 0);
  const totalRevenue = rows.reduce((s, r) => s + r.revenue, 0);
  if (rows.length === 0) {
    return <p className="px-5 py-12 text-center text-sm text-muted-foreground">{empty}</p>;
  }
  return (
    <div className="overflow-x-auto [scrollbar-width:thin]">
      <Table>
        <TableHeader>
          <TableRow className="border-b border-border/80 hover:bg-transparent">
            <TableHead className="w-12 bg-muted/20 pl-5 text-center tabular-nums">#</TableHead>
            <TableHead className="bg-muted/20 min-w-[12rem]">Product</TableHead>
            <TableHead className="hidden bg-muted/20 md:table-cell">Mix</TableHead>
            <TableHead className="bg-muted/20 text-right tabular-nums">Units</TableHead>
            <TableHead className="bg-muted/20 text-right tabular-nums">Share</TableHead>
            <TableHead className="bg-muted/20 pr-5 text-right tabular-nums">Revenue</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, i) => {
            const mixPct = maxUnits > 0 ? Math.round((row.units / maxUnits) * 100) : 0;
            const sharePct = totalUnits > 0 ? (row.units / totalUnits) * 100 : 0;
            const aov = row.units > 0 ? row.revenue / row.units : 0;
            return (
              <TableRow key={row.id} className="border-border/50 transition-colors hover:bg-muted/25">
                <TableCell className="pl-5 text-center text-xs font-semibold tabular-nums text-muted-foreground">
                  {i + 1}
                </TableCell>
                <TableCell className="max-w-[18rem]">
                  <p className="line-clamp-2 font-medium leading-snug text-foreground">{row.name}</p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
                    {aov > 0 ? `${formatUgx(aov)} / unit` : '—'}
                  </p>
                </TableCell>
                <TableCell className="hidden w-[min(28%,12rem)] md:table-cell">
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted" title={`${row.units} units`}>
                    <div
                      className={cn('h-full rounded-full transition-[width]', barClassName)}
                      style={{ width: `${Math.max(6, mixPct)}%` }}
                    />
                  </div>
                </TableCell>
                <TableCell className="text-right text-sm font-semibold tabular-nums text-foreground">
                  {row.units.toLocaleString()}
                </TableCell>
                <TableCell className="text-right text-xs tabular-nums text-muted-foreground">
                  {sharePct.toFixed(1)}%
                </TableCell>
                <TableCell className="pr-5 text-right text-sm font-semibold tabular-nums text-foreground">
                  {formatUgx(row.revenue)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <div className="flex items-center justify-between gap-3 border-t border-border/60 px-5 py-3 text-[11px] tabular-nums text-muted-foreground">
        <span>
          {rows.length} SKU{rows.length === 1 ? '' : 's'} in this list
        </span>
        <span>
          {totalUnits.toLocaleString()} units · {formatUgx(totalRevenue)}
        </span>
      </div>
    </div>
  );
}

function InventoryVelocityRow({
  rank,
  name,
  units,
  revenue,
  maxUnits,
  barClassName,
  metricLabel = 'units',
}: {
  rank: number;
  name: string;
  units: number;
  revenue: number;
  maxUnits: number;
  barClassName: string;
  /** Shown next to the numeric metric (e.g. "bookings" for services). */
  metricLabel?: string;
}) {
  const widthPct = maxUnits > 0 ? Math.max(6, Math.round((units / maxUnits) * 100)) : 6;
  return (
    <li className="flex flex-col gap-3 py-3.5 first:pt-2 last:pb-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-muted/80 text-xs font-bold tabular-nums text-muted-foreground"
          aria-hidden
        >
          {rank}
        </span>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="font-medium leading-snug text-foreground">{name}</p>
          <div
            className="h-1.5 overflow-hidden rounded-full bg-muted"
            title={`${units} ${metricLabel} in period`}
          >
            <div
              className={cn('h-full rounded-full transition-[width]', barClassName)}
              style={{ width: `${widthPct}%` }}
            />
          </div>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-0.5 sm:text-right">
        <span className="text-sm font-semibold tabular-nums text-foreground">{formatUgx(revenue)}</span>
        <span className="text-xs tabular-nums text-muted-foreground">
          {units} {metricLabel}
        </span>
      </div>
    </li>
  );
}

function NoSalesListingsExplorer({
  items,
  pricingByProductId,
}: {
  items: AdminComprehensiveAnalytics['inventory']['deadStockCandidates'];
  pricingByProductId: Map<string, AdminComprehensiveAnalytics['inventory']['pricingInsights'][number]>;
}) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('__all__');
  const [sortBy, setSortBy] = useState<'name' | 'category' | 'price'>('category');

  const normalizedItems = useMemo(
    () =>
      items.map((it) => ({
        ...it,
        category: it.category.trim() || 'Uncategorized',
      })),
    [items],
  );

  const categoryCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const it of normalizedItems) {
      m.set(it.category, (m.get(it.category) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], undefined, { sensitivity: 'base' }));
  }, [normalizedItems]);

  const chartRows = useMemo(() => {
    const top = categoryCounts.slice(0, 8);
    const rest = categoryCounts.slice(8);
    const other = rest.reduce((s, [, n]) => s + n, 0);
    const rows = top.map(([fullName, count]) => ({
      count,
      fullName,
      label: fullName.length > 20 ? `${fullName.slice(0, 20)}…` : fullName,
    }));
    if (other > 0) {
      rows.push({ count: other, fullName: 'Other', label: 'Other' });
    }
    return rows;
  }, [categoryCounts]);

  const maxCatCount = useMemo(() => Math.max(1, ...chartRows.map((r) => r.count)), [chartRows]);

  const filteredSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = normalizedItems;
    if (q.length > 0) {
      out = out.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.id.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q),
      );
    }
    if (categoryFilter !== '__all__') {
      out = out.filter((i) => i.category === categoryFilter);
    }
    const sorted = [...out];
    if (sortBy === 'price') {
      sorted.sort((a, b) => {
        const pa = pricingByProductId.get(a.id)?.price ?? -1;
        const pb = pricingByProductId.get(b.id)?.price ?? -1;
        return pb - pa || a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      });
    } else if (sortBy === 'name') {
      sorted.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
    } else {
      sorted.sort(
        (a, b) =>
          a.category.localeCompare(b.category, undefined, { sensitivity: 'base' }) ||
          a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
      );
    }
    return sorted;
  }, [normalizedItems, query, categoryFilter, sortBy, pricingByProductId]);

  const pricedInView = useMemo(
    () => filteredSorted.filter((i) => pricingByProductId.has(i.id)).length,
    [filteredSorted, pricingByProductId],
  );

  const copyProductId = useCallback((id: string) => {
    void navigator.clipboard.writeText(id).then(
      () => toast.success('Product ID copied'),
      () => toast.error('Could not copy'),
    );
  }, []);

  const clearFilters = () => {
    setQuery('');
    setCategoryFilter('__all__');
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className={cn('flex h-12 w-12 items-center justify-center', analyticsIconWellMintClass)}>
          <Package className="h-6 w-6" aria-hidden />
        </div>
        <p className="mt-4 text-sm font-semibold text-foreground">All tracked listings moved</p>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
          Every published SKU in this window had at least one unit sold. Widen the date range if you expect idle stock.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Idle SKUs</p>
          <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight">{items.length}</p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Categories</p>
          <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight">{categoryCounts.length}</p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Priced in view</p>
          <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight">
            {pricedInView}
            <span className="text-sm font-medium text-muted-foreground"> / {filteredSorted.length}</span>
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Idle mix by category
          </p>
          <div className="h-[min(16rem,42vh)] w-full min-h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartRows} layout="vertical" margin={{ top: 4, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} domain={[0, maxCatCount]} allowDecimals={false} />
                <YAxis type="category" dataKey="label" width={124} tick={{ fontSize: 10 }} interval={0} />
                <Tooltip
                  formatter={(v: number) => [`${v} listings`, 'Idle']}
                  labelFormatter={(_, payload) => {
                    const row = payload?.[0]?.payload as { fullName?: string } | undefined;
                    return row?.fullName ?? '';
                  }}
                  cursor={{ fill: 'hsl(var(--muted) / 0.35)' }}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={22} name="Listings">
                  {chartRows.map((row, i) => (
                    <Cell
                      key={`${row.fullName}-${row.count}`}
                      fill={row.fullName === 'Other' ? 'oklch(0.55 0.04 155)' : ANALYTICS_CHART_COLORS[i % ANALYTICS_CHART_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="lg:col-span-2">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Filter by category
          </p>
          <ul className="max-h-[min(16rem,42vh)] min-h-[180px] divide-y divide-border/50 overflow-y-auto overscroll-contain rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)] [scrollbar-width:thin]">
            {categoryCounts.map(([cat, n]) => {
              const active = categoryFilter === cat;
              const share = items.length > 0 ? Math.round((n / items.length) * 100) : 0;
              return (
                <li key={cat}>
                  <button
                    type="button"
                    onClick={() => setCategoryFilter(active ? '__all__' : cat)}
                    className={cn(
                      'flex w-full items-center gap-3 px-3.5 py-2.5 text-left text-sm transition-colors',
                      active ? 'bg-primary/10 font-medium text-foreground' : 'hover:bg-muted/40',
                    )}
                    aria-pressed={active}
                  >
                    <span className="min-w-0 flex-1 truncate">{cat}</span>
                    <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">{share}%</span>
                    <span className="w-7 shrink-0 text-right text-xs font-semibold tabular-nums">{n}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-border/50 pt-4 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            className="h-10 pl-9"
            placeholder="Search product, ID, or category"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Filter idle listings"
          />
        </div>
        <Select
          value={sortBy}
          onValueChange={(v) => setSortBy(v === 'name' || v === 'price' ? v : 'category')}
        >
          <SelectTrigger className="h-10 w-full sm:w-[210px]">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="category">Category, then name</SelectItem>
            <SelectItem value="name">Product name A–Z</SelectItem>
            <SelectItem value="price">Shelf price high–low</SelectItem>
          </SelectContent>
        </Select>
        {query.trim() !== '' || categoryFilter !== '__all__' ? (
          <Button type="button" variant="ghost" size="sm" className="h-10 shrink-0" onClick={clearFilters}>
            Clear
          </Button>
        ) : null}
      </div>

      {filteredSorted.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/80 bg-muted/30 px-6 py-12 text-center">
          <p className="text-sm font-medium text-foreground">No listings match these filters</p>
          <p className="mt-1 text-xs text-muted-foreground">Clear search or pick another category.</p>
          <Button type="button" variant="secondary" size="sm" className="mt-4" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      ) : (
        <div className="-mx-1 overflow-x-auto px-1 [scrollbar-width:thin]">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/80 hover:bg-transparent">
                <TableHead className="min-w-[14rem] bg-muted/20 pl-1">Product</TableHead>
                <TableHead className="bg-muted/20">Category</TableHead>
                <TableHead className="bg-muted/20 text-right tabular-nums">Price</TableHead>
                <TableHead className="hidden bg-muted/20 text-right md:table-cell">Promo</TableHead>
                <TableHead className="bg-muted/20 pr-1 text-right">ID</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSorted.map((p) => {
                const pricing = pricingByProductId.get(p.id);
                return (
                  <TableRow key={p.id} className="border-border/50 hover:bg-muted/25">
                    <TableCell className="max-w-[20rem] pl-1">
                      <p className="line-clamp-2 font-medium leading-snug text-foreground">{p.name}</p>
                    </TableCell>
                    <TableCell className="max-w-[10rem]">
                      <span className="line-clamp-2 text-xs text-muted-foreground">{p.category}</span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-sm font-semibold">
                      {pricing ? formatUgx(pricing.price) : '—'}
                    </TableCell>
                    <TableCell className="hidden text-right md:table-cell">
                      {pricing?.discountPct != null && pricing.discountPct > 0 ? (
                        <span className="text-xs font-semibold tabular-nums text-amber-800 dark:text-amber-300">
                          {pricing.discountPct}% off
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">{pricing ? 'List' : '—'}</span>
                      )}
                    </TableCell>
                    <TableCell className="pr-1 text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 rounded-md px-2 text-[11px] font-medium"
                        onClick={() => copyProductId(p.id)}
                      >
                        Copy ID
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <p className="px-1 pt-3 text-[11px] text-muted-foreground">
            Showing {filteredSorted.length} of {items.length} idle listings in this sample (up to 20 per load).
          </p>
        </div>
      )}
    </div>
  );
}

function vendorRankBadgeClass(rank: number) {
  if (rank === 1) {
    return 'bg-amber-500/20 text-amber-900 ring-1 ring-amber-500/35 dark:text-amber-300';
  }
  if (rank === 2) {
    return 'bg-slate-400/20 text-slate-800 ring-1 ring-slate-400/35 dark:text-slate-200';
  }
  if (rank === 3) {
    return 'bg-orange-600/20 text-orange-950 ring-1 ring-orange-500/40 dark:text-orange-300';
  }
  return 'bg-muted/90 text-muted-foreground';
}

function VendorAnalyticsSection({
  leaderboard,
  avgRating,
  churnRiskCount,
}: {
  leaderboard: AdminComprehensiveAnalytics['vendors']['leaderboard'];
  avgRating: number;
  churnRiskCount: number;
}) {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'revenue' | 'orders' | 'fulfillment' | 'name'>('revenue');

  const totalRevenue = useMemo(() => leaderboard.reduce((s, v) => s + v.revenue, 0), [leaderboard]);

  const chartData = useMemo(() => {
    return [...leaderboard]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 12)
      .map((v) => ({
        label: v.name.length > 20 ? `${v.name.slice(0, 20)}…` : v.name,
        revenue: v.revenue,
        fullName: v.name,
      }));
  }, [leaderboard]);

  const topThree = useMemo(() => {
    return [...leaderboard].sort((a, b) => b.revenue - a.revenue).slice(0, 3);
  }, [leaderboard]);

  const filteredSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    let rows = leaderboard;
    if (q.length > 0) {
      rows = rows.filter((v) => v.name.toLowerCase().includes(q) || v.vendorId.toLowerCase().includes(q));
    }
    const sorted = [...rows];
    switch (sortBy) {
      case 'orders':
        sorted.sort((a, b) => b.orders - a.orders);
        break;
      case 'fulfillment':
        sorted.sort((a, b) => b.fulfillmentRate - a.fulfillmentRate);
        break;
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
        break;
      default:
        sorted.sort((a, b) => b.revenue - a.revenue);
    }
    return sorted;
  }, [leaderboard, query, sortBy]);

  const rowMaxRevenue = useMemo(
    () => Math.max(1, ...filteredSorted.map((v) => v.revenue)),
    [filteredSorted],
  );

  const avgRevenuePerVendor = leaderboard.length > 0 ? totalRevenue / leaderboard.length : 0;

  if (leaderboard.length === 0) {
    return (
      <div className="space-y-6">
        <p className="text-sm text-muted-foreground">
          No vendor revenue rows match the current filters. Adjust the date range or clear vendor / category filters
          above.
        </p>
        <div className="no-print flex justify-end">
          <Button type="button" variant="outline" size="sm" className="shrink-0 gap-2" asChild>
            <Link href="/admin/vendors">
              <Store className="h-3.5 w-3.5" />
              Vendor directory
            </Link>
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <KpiCard label="Avg. vendor rating" value={avgRating > 0 ? avgRating.toFixed(2) : '—'} sub="Platform-wide signal" />
          <KpiCard label="Vendors with no revenue" value={String(churnRiskCount)} sub="In selected filters" />
          <KpiCard label="Leaderboard rows" value="0" sub="Try widening filters" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="no-print flex justify-end">
        <Button type="button" variant="outline" size="sm" className="shrink-0 gap-2" asChild>
          <Link href="/admin/vendors">
            <ExternalLink className="h-3.5 w-3.5" />
            Vendor directory
          </Link>
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className={analyticsStatTileClass}>
          <div className="flex items-center gap-2 text-violet-800 dark:text-violet-300">
            <Star className="h-4 w-4 shrink-0 fill-violet-500/25 text-violet-600 dark:text-violet-400" aria-hidden />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Avg. rating</span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
            {avgRating > 0 ? avgRating.toFixed(2) : '—'}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Aggregated vendor stars in range</p>
        </div>
        <div className={analyticsStatTileClass}>
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
            <span className="text-[11px] font-semibold uppercase tracking-wider">No revenue</span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">{churnRiskCount}</p>
          <p className="mt-1 text-xs text-muted-foreground">Vendors at risk in this filter set</p>
        </div>
        <div className={analyticsStatTileClass}>
          <div className="flex items-center gap-2 text-sky-800 dark:text-sky-300">
            <TrendingUp className="h-4 w-4 shrink-0" aria-hidden />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Ranked sellers</span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">{leaderboard.length}</p>
          <p className="mt-1 text-xs text-muted-foreground">With revenue in leaderboard</p>
        </div>
        <div className={analyticsStatTileClass}>
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
            <BarChart3 className="h-4 w-4 shrink-0" aria-hidden />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Total (leaderboard)</span>
          </div>
          <p className="mt-2 text-lg font-bold tabular-nums leading-snug tracking-tight text-foreground sm:text-xl">
            {formatUgx(totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            ~{formatUgx(avgRevenuePerVendor)} avg / vendor
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)] lg:col-span-3">
          <div className="border-b border-border/60 bg-muted/30 px-4 py-3 sm:px-5">
            <h4 className="text-sm font-semibold tracking-tight text-[var(--admin-navy)]">Revenue by vendor</h4>
            <p className="mt-0.5 text-xs text-muted-foreground">Top {Math.min(12, leaderboard.length)} by product revenue in this period.</p>
          </div>
          <div className="p-4 sm:p-5">
            <div className="h-[min(20rem,50vh)] w-full min-h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : `${Math.round(v / 1000)}k`)} />
                  <YAxis type="category" dataKey="label" width={128} tick={{ fontSize: 10 }} interval={0} />
                  <Tooltip
                    formatter={(v: number) => [formatUgx(Number(v)), 'Revenue']}
                    labelFormatter={(_, payload) => {
                      const row = payload?.[0]?.payload as { fullName?: string } | undefined;
                      return row?.fullName ?? '';
                    }}
                  />
                  <Bar dataKey="revenue" radius={[0, 6, 6, 0]} name="Revenue">
                    {chartData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:col-span-2">
          <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)]">
            <div className="border-b border-border/60 bg-muted/30 px-4 py-3">
              <h4 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-[var(--admin-navy)]">
                <Trophy className="h-4 w-4 text-amber-500" aria-hidden />
                Top 3 spotlight
              </h4>
              <p className="mt-0.5 text-xs text-muted-foreground">By revenue — quick jump to workspace.</p>
            </div>
            <ul className="divide-y divide-border/50">
              {topThree.map((v, i) => (
                <li key={v.vendorId} className="flex items-center gap-3 px-4 py-3">
                  <span
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold tabular-nums',
                      vendorRankBadgeClass(i + 1),
                    )}
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">{v.name}</p>
                    <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                      {formatUgx(v.revenue)} · {v.orders} orders · {(v.fulfillmentRate * 100).toFixed(0)}% fulfill
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" className="no-print h-8 w-8 shrink-0" asChild>
                    <Link href={`/admin/vendors/${encodeURIComponent(v.vendorId)}`} aria-label={`Open ${v.name}`}>
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)]">
        <div className="border-b border-border/60 bg-muted/30 px-4 py-3 sm:px-5">
          <h4 className="text-sm font-semibold tracking-tight text-[var(--admin-navy)]">Full leaderboard</h4>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Search, sort, and open any vendor. Position numbers follow your sort. Revenue bars scale to the largest row
            in the current results.
          </p>
        </div>
        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative min-w-0 flex-1 sm:max-w-md">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                className="h-10 pl-9"
                placeholder="Search vendor name or ID…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Filter vendors"
              />
            </div>
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as 'revenue' | 'orders' | 'fulfillment' | 'name')}>
              <SelectTrigger className="h-10 w-full sm:w-[220px]">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="revenue">Sort: Revenue (high → low)</SelectItem>
                <SelectItem value="orders">Sort: Orders (high → low)</SelectItem>
                <SelectItem value="fulfillment">Sort: Fulfillment (high → low)</SelectItem>
                <SelectItem value="name">Sort: Name (A–Z)</SelectItem>
              </SelectContent>
            </Select>
            {query.trim() !== '' && (
              <Button type="button" variant="ghost" size="sm" className="h-10" onClick={() => setQuery('')}>
                Clear search
              </Button>
            )}
          </div>

          {filteredSorted.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/80 bg-muted/30 py-12 text-center">
              <Search className="mx-auto h-8 w-8 text-muted-foreground/60" aria-hidden />
              <p className="mt-2 text-sm font-medium text-foreground">No vendors match</p>
              <p className="mt-1 text-xs text-muted-foreground">Try a different search term.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredSorted.map((v, i) => {
                const rank = i + 1;
                const revPct = rowMaxRevenue > 0 ? Math.max(8, Math.round((v.revenue / rowMaxRevenue) * 100)) : 8;
                const fulfillPct = Math.round(v.fulfillmentRate * 100);
                return (
                  <li
                    key={v.vendorId}
                    className={cn(analyticsSoftCardHoverClass, 'p-4 hover:bg-muted/20')}
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-4">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <span
                          className={cn(
                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold tabular-nums',
                            sortBy === 'revenue' && rank <= 3
                              ? vendorRankBadgeClass(rank)
                              : 'bg-muted/90 text-muted-foreground',
                          )}
                          aria-hidden
                        >
                          {rank}
                        </span>
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold leading-snug text-foreground">{v.name}</p>
                            <Badge variant="outline" className="font-mono text-[10px] font-normal text-muted-foreground">
                              {v.vendorId.length > 14 ? `${v.vendorId.slice(0, 14)}…` : v.vendorId}
                            </Badge>
                          </div>
                          <div
                            className="h-1.5 overflow-hidden rounded-full bg-muted"
                            title={`${formatUgx(v.revenue)} in this result set`}
                          >
                            <div
                              className="h-full rounded-full bg-violet-500/85 dark:bg-violet-400/80"
                              style={{ width: `${revPct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 sm:shrink-0 sm:justify-end">
                        <div className="text-right">
                          <p className="text-sm font-semibold tabular-nums text-foreground">{formatUgx(v.revenue)}</p>
                          <p className="text-xs tabular-nums text-muted-foreground">{v.orders} orders</p>
                        </div>
                        <span
                          className={cn(
                            'inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium tabular-nums',
                            fulfillPct >= 90 && 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300',
                            fulfillPct >= 70 &&
                              fulfillPct < 90 &&
                              'border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200',
                            fulfillPct < 70 && 'border-rose-500/35 bg-rose-500/10 text-rose-800 dark:text-rose-300',
                          )}
                        >
                          {fulfillPct}% fulfill
                        </span>
                        <Button variant="outline" size="sm" className="no-print h-9 shrink-0 gap-1.5 px-3" asChild>
                          <Link href={`/admin/vendors/${encodeURIComponent(v.vendorId)}`}>
                            Open
                            <ExternalLink className="h-3.5 w-3.5 opacity-70" />
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function formatOrderStatusLabel(status: string) {
  const t = status.replace(/_/g, ' ').trim();
  if (!t) return status;
  return t.replace(/\b\w/g, (c) => c.toUpperCase());
}

function OrdersAnalyticsSection({
  orders,
  productOrdersCount,
  servicePaymentsCount,
}: {
  orders: AdminComprehensiveAnalytics['orders'];
  productOrdersCount: number;
  servicePaymentsCount: number;
}) {
  const [statusQuery, setStatusQuery] = useState('');

  const successPct = orders.successPaymentRate * 100;
  const failurePct = orders.failurePaymentRate * 100;
  const paymentOtherPct = Math.max(0, 100 - successPct - failurePct);

  const statusRows = useMemo(() => {
    const rows = Object.entries(orders.statusMix).map(([status, count]) => ({ status, count }));
    rows.sort((a, b) => b.count - a.count);
    return rows;
  }, [orders.statusMix]);

  const statusBreakdownTotal = useMemo(
    () => statusRows.reduce((s, r) => s + r.count, 0),
    [statusRows],
  );

  const filteredStatusRows = useMemo(() => {
    const q = statusQuery.trim().toLowerCase();
    if (!q) return statusRows;
    return statusRows.filter(
      (r) =>
        r.status.toLowerCase().includes(q) || formatOrderStatusLabel(r.status).toLowerCase().includes(q),
    );
  }, [statusRows, statusQuery]);

  const maxStatusCount = useMemo(
    () => Math.max(1, ...filteredStatusRows.map((r) => r.count)),
    [filteredStatusRows],
  );

  const statusChartData = useMemo(() => {
    return statusRows.slice(0, 14).map((r) => ({
      label:
        formatOrderStatusLabel(r.status).length > 18
          ? `${formatOrderStatusLabel(r.status).slice(0, 18)}…`
          : formatOrderStatusLabel(r.status),
      count: r.count,
      key: r.status,
    }));
  }, [statusRows]);

  return (
    <div className="space-y-8">
      <div className="no-print flex justify-end">
        <Button type="button" variant="outline" size="sm" className="shrink-0 gap-2" asChild>
          <Link href="/admin/orders">
            <ExternalLink className="h-3.5 w-3.5" />
            Orders desk
          </Link>
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className={analyticsStatTileClass}>
          <div className="flex items-center gap-2 text-sky-800 dark:text-sky-300">
            <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Product orders</span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">{productOrdersCount}</p>
          <p className="mt-1 text-xs text-muted-foreground">Checkout rows with product lines (period)</p>
        </div>
        <div className={analyticsStatTileClass}>
          <div className="flex items-center gap-2 text-indigo-800 dark:text-indigo-300">
            <Wrench className="h-4 w-4 shrink-0" aria-hidden />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Service payments</span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
            {servicePaymentsCount}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Succeeded service checkouts (period)</p>
        </div>
        <div className={analyticsStatTileClass}>
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Payment success</span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
            {successPct.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Share of collections succeeded</p>
        </div>
        <div className={analyticsStatTileClass}>
          <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300">
            <XCircle className="h-4 w-4 shrink-0" aria-hidden />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Payment failure</span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
            {failurePct.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Share of collections failed</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)] lg:col-span-3">
          <div className="border-b border-border/60 bg-muted/30 px-4 py-3 sm:px-5">
            <h4 className="text-sm font-semibold tracking-tight text-[var(--admin-navy)]">Payment outcome mix</h4>
            <p className="mt-0.5 text-xs text-muted-foreground">Approximate split of tracked collection attempts in range.</p>
          </div>
          <div className="space-y-4 p-4 sm:p-5">
            <div className="flex h-4 overflow-hidden rounded-full bg-muted">
              {successPct > 0 ? (
                <div
                  className="bg-emerald-500 transition-all dark:bg-emerald-400"
                  style={{ width: `${successPct}%` }}
                  title={`Succeeded ${successPct.toFixed(1)}%`}
                />
              ) : null}
              {failurePct > 0 ? (
                <div
                  className="bg-rose-500 transition-all dark:bg-rose-400"
                  style={{ width: `${failurePct}%` }}
                  title={`Failed ${failurePct.toFixed(1)}%`}
                />
              ) : null}
              {paymentOtherPct > 0.05 ? (
                <div
                  className="bg-muted-foreground/25"
                  style={{ width: `${paymentOtherPct}%` }}
                  title={`Other / pending ${paymentOtherPct.toFixed(1)}%`}
                />
              ) : null}
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-emerald-500" aria-hidden />
                <span className="text-muted-foreground">Succeeded</span>
                <span className="font-semibold tabular-nums text-foreground">{successPct.toFixed(1)}%</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-rose-500" aria-hidden />
                <span className="text-muted-foreground">Failed</span>
                <span className="font-semibold tabular-nums text-foreground">{failurePct.toFixed(1)}%</span>
              </li>
              {paymentOtherPct > 0.05 ? (
                <li className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-muted-foreground/40" aria-hidden />
                  <span className="text-muted-foreground">Other</span>
                  <span className="font-semibold tabular-nums text-foreground">{paymentOtherPct.toFixed(1)}%</span>
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)] lg:col-span-2">
          <div className="border-b border-border/60 bg-muted/30 px-4 py-3">
            <h4 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-[var(--admin-navy)]">
              <Timer className="h-4 w-4 text-cyan-600 dark:text-cyan-400" aria-hidden />
              Fulfillment clock
            </h4>
            <p className="mt-0.5 text-xs text-muted-foreground">Mean hours from created → last update (product orders).</p>
          </div>
          <div className="flex flex-col justify-center gap-2 p-5">
            <p className="text-3xl font-bold tabular-nums tracking-tight text-foreground">
              {orders.avgProcessingHours != null ? `${orders.avgProcessingHours.toFixed(1)}` : '—'}
              {orders.avgProcessingHours != null ? (
                <span className="ml-1 text-lg font-semibold text-muted-foreground">h</span>
              ) : null}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {orders.avgProcessingHours != null
                ? 'Lower is faster to terminal status; spikes often correlate with carrier or vendor delays.'
                : 'Not enough product orders with timestamps in this window.'}
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)]">
        <div className="border-b border-border/60 bg-muted/30 px-4 py-3 sm:px-5">
          <h4 className="text-sm font-semibold tracking-tight text-[var(--admin-navy)]">Product order status mix</h4>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Distribution of <span className="tabular-nums font-medium text-foreground">{statusBreakdownTotal}</span>{' '}
            in-range product orders (after catalog filters). Search to focus a state.
          </p>
        </div>
        <div className="space-y-6 p-4 sm:p-5">
          {statusRows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/80 bg-muted/30 py-12 text-center">
              <ShoppingCart className="mx-auto h-9 w-9 text-muted-foreground/60" aria-hidden />
              <p className="mt-3 text-sm font-medium text-foreground">No product orders in this window</p>
              <p className="mt-1 text-xs text-muted-foreground">Widen the date range or relax vendor / category filters.</p>
            </div>
          ) : (
            <>
              <div className="h-[min(16rem,40vh)] w-full min-h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={statusChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 12, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                    <YAxis type="category" dataKey="label" width={108} tick={{ fontSize: 10 }} interval={0} />
                    <Tooltip
                      formatter={(v: number) => [v, 'Orders']}
                      labelFormatter={(_, payload) => {
                        const row = payload?.[0]?.payload as { key?: string } | undefined;
                        return row?.key != null ? formatOrderStatusLabel(row.key) : '';
                      }}
                    />
                    <Bar dataKey="count" radius={[0, 6, 6, 0]} name="Orders">
                      {statusChartData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-3">
                <div className="relative max-w-md">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    className="h-10 pl-9"
                    placeholder="Filter statuses…"
                    value={statusQuery}
                    onChange={(e) => setStatusQuery(e.target.value)}
                    aria-label="Filter order statuses"
                  />
                </div>
                {filteredStatusRows.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No statuses match that search.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {filteredStatusRows.map((row) => {
                      const pct =
                        statusBreakdownTotal > 0 ? Math.round((row.count / statusBreakdownTotal) * 1000) / 10 : 0;
                      const barPct = maxStatusCount > 0 ? Math.max(6, Math.round((row.count / maxStatusCount) * 100)) : 6;
                      return (
                        <li
                          key={row.status}
                          className="rounded-2xl border border-border/70 bg-muted/30 px-3 py-2.5 sm:px-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <Badge variant="secondary" className="max-w-[min(100%,14rem)] truncate font-normal">
                                {formatOrderStatusLabel(row.status)}
                              </Badge>
                              <span className="text-xs tabular-nums text-muted-foreground">{pct}% of mix</span>
                            </div>
                            <span className="text-sm font-semibold tabular-nums text-foreground">{row.count}</span>
                          </div>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted/80">
                            <div
                              className="h-full rounded-full bg-cyan-500/80 dark:bg-cyan-400/75"
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function MarketingAnalyticsSection({ marketing }: { marketing: AdminComprehensiveAnalytics['marketing'] }) {
  const [campaignQuery, setCampaignQuery] = useState('');
  const [campaignSort, setCampaignSort] = useState<'uses' | 'code' | 'headroom'>('uses');
  const [proxyQuery, setProxyQuery] = useState('');

  const { campaigns, proxyMostViewed, trafficNote, cpaNote, searchTermsNote } = marketing;

  const activeCampaigns = useMemo(() => campaigns.filter((c) => c.active).length, [campaigns]);
  const totalRedemptions = useMemo(() => campaigns.reduce((s, c) => s + c.uses, 0), [campaigns]);
  const exhaustedCampaigns = useMemo(
    () => campaigns.filter((c) => c.maxUses > 0 && c.uses >= c.maxUses).length,
    [campaigns],
  );

  const filteredCampaigns = useMemo(() => {
    const q = campaignQuery.trim().toLowerCase();
    let rows = campaigns;
    if (q.length > 0) {
      rows = rows.filter(
        (c) => c.code.toLowerCase().includes(q) || c.discountType.toLowerCase().includes(q),
      );
    }
    const sorted = [...rows];
    switch (campaignSort) {
      case 'code':
        sorted.sort((a, b) => a.code.localeCompare(b.code, undefined, { sensitivity: 'base' }));
        break;
      case 'headroom':
        sorted.sort((a, b) => {
          const headA = a.maxUses > 0 ? a.maxUses - a.uses : Number.MAX_SAFE_INTEGER;
          const headB = b.maxUses > 0 ? b.maxUses - b.uses : Number.MAX_SAFE_INTEGER;
          return headB - headA;
        });
        break;
      default:
        sorted.sort((a, b) => b.uses - a.uses);
    }
    return sorted;
  }, [campaigns, campaignQuery, campaignSort]);

  const campaignChartData = useMemo(() => {
    return [...campaigns]
      .sort((a, b) => b.uses - a.uses)
      .slice(0, 12)
      .map((c) => ({
        label: c.code.length > 16 ? `${c.code.slice(0, 16)}…` : c.code,
        uses: c.uses,
        fullCode: c.code,
      }));
  }, [campaigns]);

  const maxChartUses = useMemo(() => Math.max(1, ...campaignChartData.map((d) => d.uses)), [campaignChartData]);

  const topCampaignSpotlight = useMemo(() => {
    return [...campaigns].sort((a, b) => b.uses - a.uses).slice(0, 4);
  }, [campaigns]);

  const maxProxyScore = useMemo(
    () => Math.max(1, ...proxyMostViewed.map((p) => p.score)),
    [proxyMostViewed],
  );

  const filteredProxy = useMemo(() => {
    const q = proxyQuery.trim().toLowerCase();
    if (!q) return proxyMostViewed;
    return proxyMostViewed.filter(
      (p) => p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q),
    );
  }, [proxyMostViewed, proxyQuery]);

  const proxyChartData = useMemo(() => {
    return [...proxyMostViewed]
      .slice(0, 12)
      .map((p) => ({
        label: p.name.length > 18 ? `${p.name.slice(0, 18)}…` : p.name,
        score: p.score,
        fullName: p.name,
      }));
  }, [proxyMostViewed]);

  const copyCode = useCallback((code: string) => {
    void navigator.clipboard.writeText(code).then(
      () => toast.success('Code copied'),
      () => toast.error('Could not copy'),
    );
  }, []);

  return (
    <div className="space-y-8">
      <div className="no-print flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" size="sm" className="gap-2" asChild>
          <Link href="/admin/promotions">
            <Tag className="h-3.5 w-3.5" />
            Promotions
          </Link>
        </Button>
        <Button type="button" variant="outline" size="sm" className="gap-2" asChild>
          <Link href="/admin/products">
            <Package className="h-3.5 w-3.5" />
            Catalog
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="flex gap-3 rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)] p-4">
          <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center', analyticsIconWellMutedClass)}>
            <Globe className="h-5 w-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Traffic & attribution</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{trafficNote}</p>
          </div>
        </div>
        <div className="flex gap-3 rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)] p-4">
          <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center', analyticsIconWellMutedClass)}>
            <DollarSign className="h-5 w-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Acquisition cost</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{cpaNote}</p>
          </div>
        </div>
        <div className="flex gap-3 rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)] p-4">
          <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center', analyticsIconWellMutedClass)}>
            <Search className="h-5 w-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">On-site search</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{searchTermsNote}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className={analyticsStatTileClass}>
          <div className="flex items-center gap-2 text-fuchsia-800 dark:text-fuchsia-300">
            <Tag className="h-4 w-4 shrink-0" aria-hidden />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Campaigns</span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">{campaigns.length}</p>
          <p className="mt-1 text-xs text-muted-foreground">Rows in this admin sample (up to 12)</p>
        </div>
        <div className={analyticsStatTileClass}>
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Active now</span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">{activeCampaigns}</p>
          <p className="mt-1 text-xs text-muted-foreground">Promotions flagged active in catalog</p>
        </div>
        <div className={analyticsStatTileClass}>
          <div className="flex items-center gap-2 text-sky-800 dark:text-sky-300">
            <TrendingUp className="h-4 w-4 shrink-0" aria-hidden />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Redemptions</span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">{totalRedemptions}</p>
          <p className="mt-1 text-xs text-muted-foreground">Sum of reported uses in sample</p>
        </div>
        <div className={analyticsStatTileClass}>
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
            <span className="text-[11px] font-semibold uppercase tracking-wider">At cap</span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">{exhaustedCampaigns}</p>
          <p className="mt-1 text-xs text-muted-foreground">Uses ≥ max (finite caps only)</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)] lg:col-span-3">
          <div className="border-b border-border/60 bg-muted/30 px-4 py-3 sm:px-5">
            <h4 className="text-sm font-semibold tracking-tight text-[var(--admin-navy)]">Redemptions by code</h4>
            <p className="mt-0.5 text-xs text-muted-foreground">Top campaigns by current-use counter in this export.</p>
          </div>
          <div className="p-4 sm:p-5">
            {campaignChartData.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Tag className="h-10 w-10 text-muted-foreground/50" aria-hidden />
                <p className="mt-3 text-sm font-medium text-foreground">No promotion rows</p>
                <p className="mt-1 text-xs text-muted-foreground">Create a campaign under Promotions to see it here.</p>
              </div>
            ) : (
              <div className="h-[min(18rem,42vh)] w-full min-h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={campaignChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 12, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11 }} domain={[0, maxChartUses]} allowDecimals={false} />
                    <YAxis type="category" dataKey="label" width={112} tick={{ fontSize: 10 }} interval={0} />
                    <Tooltip
                      formatter={(v: number) => [v, 'Uses']}
                      labelFormatter={(_, payload) => {
                        const row = payload?.[0]?.payload as { fullCode?: string } | undefined;
                        return row?.fullCode ?? '';
                      }}
                    />
                    <Bar dataKey="uses" radius={[0, 6, 6, 0]} name="Uses">
                      {campaignChartData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)] lg:col-span-2">
          <div className="border-b border-border/60 bg-muted/30 px-4 py-3">
            <h4 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-[var(--admin-navy)]">
              <Tag className="h-4 w-4 text-fuchsia-500" aria-hidden />
              Hot codes
            </h4>
            <p className="mt-0.5 text-xs text-muted-foreground">Quick copy for support or social.</p>
          </div>
          <ul className="divide-y divide-border/50">
            {topCampaignSpotlight.length === 0 ? (
              <li className="px-4 py-8 text-center text-sm text-muted-foreground">No campaigns yet.</li>
            ) : (
              topCampaignSpotlight.map((c) => {
                const pct = c.maxUses > 0 ? Math.min(100, Math.round((c.uses / c.maxUses) * 100)) : null;
                return (
                  <li key={c.code} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="rounded-md bg-muted/80 px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                          {c.code}
                        </code>
                        {c.active ? (
                          <Badge className="h-5 text-[10px]">Active</Badge>
                        ) : (
                          <Badge variant="secondary" className="h-5 text-[10px] font-normal">
                            Paused
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {c.uses} uses
                        {c.maxUses > 0 ? ` · cap ${c.maxUses}` : ' · no cap'}
                        {pct != null ? ` · ${pct}% full` : null}
                      </p>
                      {c.maxUses > 0 ? (
                        <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all',
                              pct != null && pct >= 95 ? 'bg-amber-500' : 'bg-fuchsia-500/85',
                            )}
                            style={{ width: `${pct ?? 0}%` }}
                          />
                        </div>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0"
                      onClick={() => copyCode(c.code)}
                      aria-label={`Copy code ${c.code}`}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)]">
        <div className="border-b border-border/60 bg-muted/30 px-4 py-3 sm:px-5">
          <h4 className="text-sm font-semibold tracking-tight text-[var(--admin-navy)]">All campaigns in sample</h4>
          <p className="mt-0.5 text-xs text-muted-foreground">Search, sort, and inspect discount type & caps.</p>
        </div>
        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative min-w-0 flex-1 sm:max-w-md">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                className="h-10 pl-9"
                placeholder="Search code or discount type…"
                value={campaignQuery}
                onChange={(e) => setCampaignQuery(e.target.value)}
                aria-label="Filter campaigns"
              />
            </div>
            <Select
              value={campaignSort}
              onValueChange={(v) => setCampaignSort(v as 'uses' | 'code' | 'headroom')}
            >
              <SelectTrigger className="h-10 w-full sm:w-[240px]">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="uses">Sort: Uses (high → low)</SelectItem>
                <SelectItem value="code">Sort: Code (A–Z)</SelectItem>
                <SelectItem value="headroom">Sort: Headroom (most room first)</SelectItem>
              </SelectContent>
            </Select>
            {campaignQuery.trim() !== '' && (
              <Button type="button" variant="ghost" size="sm" className="h-10" onClick={() => setCampaignQuery('')}>
                Clear
              </Button>
            )}
          </div>

          {filteredCampaigns.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/80 bg-muted/30 py-10 text-center text-sm text-muted-foreground">
              No campaigns match that filter.
            </div>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredCampaigns.map((c) => {
                const pct = c.maxUses > 0 ? Math.min(100, Math.round((c.uses / c.maxUses) * 100)) : null;
                const barW = pct ?? (c.uses > 0 ? 100 : 0);
                return (
                  <li
                    key={c.code}
                    className={cn(analyticsSoftMutedStripClass, 'p-4 shadow-[var(--admin-shadow-sm)] transition-all duration-200 hover:bg-muted/40 hover:shadow-[var(--admin-shadow-md)]')}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <code className="font-mono text-sm font-semibold text-foreground">{c.code}</code>
                        <p className="mt-1 text-xs text-muted-foreground">{c.discountType}</p>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        {c.active ? <Badge className="text-[10px]">Active</Badge> : <Badge variant="secondary" className="text-[10px] font-normal">Off</Badge>}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => copyCode(c.code)}
                          aria-label={`Copy ${c.code}`}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    <div className="mt-3 flex items-baseline justify-between gap-2 text-sm">
                      <span className="tabular-nums text-muted-foreground">
                        <span className="font-semibold text-foreground">{c.uses}</span> /{' '}
                        {c.maxUses > 0 ? c.maxUses : '∞'} uses
                      </span>
                      {pct != null ? (
                        <span className="text-xs font-medium tabular-nums text-muted-foreground">{pct}%</span>
                      ) : null}
                    </div>
                    {c.maxUses > 0 ? (
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn(
                            'h-full rounded-full',
                            pct != null && pct >= 100 ? 'bg-amber-500' : 'bg-fuchsia-500/80',
                          )}
                          style={{ width: `${barW}%` }}
                        />
                      </div>
                    ) : c.uses > 0 ? (
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className="h-full w-full rounded-full bg-fuchsia-500/40" />
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)]">
        <div className="border-b border-border/60 bg-muted/30 px-4 py-3 sm:px-5">
          <h4 className="text-sm font-semibold tracking-tight text-[var(--admin-navy)]">Merchandising proxy</h4>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Featured listings weighted by a simple sales signal — not true page views until events are logged.
          </p>
        </div>
        <div className="space-y-6 p-4 sm:p-5">
          {proxyMostViewed.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/80 bg-muted/30 py-12 text-center">
              <BarChart3 className="mx-auto h-9 w-9 text-muted-foreground/60" aria-hidden />
              <p className="mt-3 text-sm font-medium text-foreground">No merchandising scores</p>
              <p className="mt-1 text-xs text-muted-foreground">Feature products in the catalog to populate this list.</p>
            </div>
          ) : (
            <>
              <div className="h-[min(16rem,38vh)] w-full min-h-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={proxyChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 12, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                    <YAxis type="category" dataKey="label" width={120} tick={{ fontSize: 10 }} interval={0} />
                    <Tooltip
                      formatter={(v: number) => [v, 'Score']}
                      labelFormatter={(_, payload) => {
                        const row = payload?.[0]?.payload as { fullName?: string } | undefined;
                        return row?.fullName ?? '';
                      }}
                    />
                    <Bar dataKey="score" radius={[0, 6, 6, 0]} fill="#c026d3" name="Score" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="relative max-w-md">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  className="h-10 pl-9"
                  placeholder="Filter listings…"
                  value={proxyQuery}
                  onChange={(e) => setProxyQuery(e.target.value)}
                  aria-label="Filter merchandising list"
                />
              </div>

              {filteredProxy.length === 0 ? (
                <p className="text-sm text-muted-foreground">No listings match that search.</p>
              ) : (
                <ul className="space-y-2">
                  {filteredProxy.map((p) => {
                    const w = maxProxyScore > 0 ? Math.max(8, Math.round((p.score / maxProxyScore) * 100)) : 8;
                    return (
                      <li
                        key={p.id}
                        className="rounded-2xl border border-border/70 bg-muted/30 px-3 py-2.5 sm:px-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="min-w-0 font-medium leading-snug text-foreground line-clamp-2">{p.name}</span>
                          <span className="shrink-0 text-sm font-semibold tabular-nums text-fuchsia-700 dark:text-fuchsia-400">
                            {p.score}
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted/80">
                          <div
                            className="h-full rounded-full bg-fuchsia-500/75 dark:bg-fuchsia-400/70"
                            style={{ width: `${w}%` }}
                          />
                        </div>
                        <p className="mt-1.5 truncate font-mono text-[10px] text-muted-foreground">{p.id}</p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function downloadAnalyticsCsv(data: AdminComprehensiveAnalytics) {
  const csv = buildAdminAnalyticsCsv(data);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mygarage-analytics-${format(new Date(), 'yyyy-MM-dd-HHmm')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  toast.success('Full analytics CSV downloaded');
}

function KpiCard(props: Parameters<typeof AnalyticsMetricCard>[0]) {
  return <AnalyticsMetricCard {...props} />;
}

export function AdminAnalyticsClient() {
  const [preset, setPreset] = useState<'7d' | '30d' | '90d' | 'ytd' | 'custom'>('30d');
  const [fromStr, setFromStr] = useState(() => format(new Date(Date.now() - 30 * 86400000), 'yyyy-MM-dd'));
  const [toStr, setToStr] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [vendorId, setVendorId] = useState('');
  const [productCategory, setProductCategory] = useState('');
  const [serviceCategory, setServiceCategory] = useState('');
  const [data, setData] = useState<AdminComprehensiveAnalytics | null>(null);
  const dataRef = useRef<AdminComprehensiveAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [compareMode, setCompareMode] = useState(true);
  const [activeTab, setActiveTab] = useState<AnalyticsTabValue>('overview');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const primaryGroup = TAB_TO_GROUP[activeTab];
  const activeGroup = ANALYTICS_GROUPS.find((g) => g.id === primaryGroup) ?? ANALYTICS_GROUPS[0];
  const activeFilterCount = [vendorId, productCategory, serviceCategory].filter(Boolean).length;

  const selectGroup = useCallback((groupId: AnalyticsGroupId) => {
    const group = ANALYTICS_GROUPS.find((g) => g.id === groupId);
    if (!group) return;
    setActiveTab(group.tabs[0].value);
  }, []);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const applyPreset = useCallback((p: typeof preset) => {
    const to = new Date();
    let from = new Date();
    if (p === '7d') from = new Date(to.getTime() - 7 * 86400000);
    else if (p === '30d') from = new Date(to.getTime() - 30 * 86400000);
    else if (p === '90d') from = new Date(to.getTime() - 90 * 86400000);
    else if (p === 'ytd') from = new Date(to.getFullYear(), 0, 1);
    else return;
    setFromStr(format(from, 'yyyy-MM-dd'));
    setToStr(format(to, 'yyyy-MM-dd'));
  }, []);

  const load = useCallback(async () => {
    const hasData = dataRef.current != null;
    const hadDataBeforeRequest = hasData;
    try {
      setError(null);
      if (hasData) setRefreshing(true);
      else setLoading(true);

      const from = new Date(`${fromStr}T00:00:00.000Z`);
      const to = new Date(`${toStr}T23:59:59.999Z`);
      const q = buildQuery({
        from: from.toISOString(),
        to: to.toISOString(),
        vendorId: vendorId || undefined,
        productCategory: productCategory || undefined,
        serviceCategory: serviceCategory || undefined,
      });
      const url = `/api/admin-analytics${q}`;
      const { adminFetchJson, setAdminQuery, peekAdminQuery } = await import(
        '@/lib/admin/admin-query-cache'
      );
      const cached = peekAdminQuery<AdminComprehensiveAnalytics>(url);
      if (cached?.overview && !hasData) {
        setData(cached);
        dataRef.current = cached;
        setLoading(false);
        setRefreshing(true);
      }
      let payload: AdminComprehensiveAnalytics | { error?: string; hint?: string };
      try {
        payload = await adminFetchJson(url, { force: true, staleMs: 60_000 });
      } catch {
        payload = await adminFetchJson(`/api/admin/analytics${q}`, { force: true, staleMs: 60_000 });
      }
      if (payload && typeof payload === 'object' && 'error' in payload && (payload as { error?: string }).error) {
        const errObj = payload as { error?: string; hint?: string };
        const msg = [errObj.error, errObj.hint].filter(Boolean).join(' — ') || 'Request failed';
        throw new Error(msg);
      }
      const next = payload as AdminComprehensiveAnalytics;
      if (!next?.overview) {
        throw new Error('Invalid analytics response from server');
      }
      setAdminQuery(url, next);
      setData(next);
      dataRef.current = next;
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : 'Could not load analytics. Check your connection and try again.');
      if (!dataRef.current) setData(null);
      if (hadDataBeforeRequest) toast.error('Could not refresh analytics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [fromStr, toStr, vendorId, productCategory, serviceCategory]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!autoRefresh) return;
    const t = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      void load();
    }, 60000);
    return () => clearInterval(t);
  }, [autoRefresh, load]);

  useEffect(() => {
    if (preset === 'custom') return;
    applyPreset(preset);
  }, [preset, applyPreset]);

  const categoryCompareData = useMemo(() => {
    if (!data) return [];
    return data.sales.revenueByCategory.map((c) => ({
      name: c.name.length > 16 ? `${c.name.slice(0, 16)}…` : c.name,
      current: c.revenue,
      previous: Math.max(0, c.revenue * (1 - (data.overview.revenueMomPct ?? 0) / 100)),
    }));
  }, [data]);

  const heatMax = useMemo(() => {
    if (!data) return 1;
    return Math.max(
      1,
      ...data.heatmapWeekday.map((h) => h.productOrders + h.serviceBookings),
    );
  }, [data]);

  const heatmapPeakDay = useMemo(() => {
    if (!data?.heatmapWeekday.length) return null;
    return data.heatmapWeekday.reduce((best, h) => {
      const t = h.productOrders + h.serviceBookings;
      const bt = best.productOrders + best.serviceBookings;
      return t > bt ? h : best;
    });
  }, [data]);

  const alertStats = useMemo(() => {
    if (!data) return { critical: 0, warning: 0, info: 0, total: 0 };
    const critical = data.alerts.filter((a) => a.severity === 'critical').length;
    const warning = data.alerts.filter((a) => a.severity === 'warning').length;
    const info = data.alerts.filter((a) => a.severity === 'info').length;
    return { critical, warning, info, total: data.alerts.length };
  }, [data]);

  const sortedAlerts = useMemo(() => {
    if (!data) return [];
    const rank: Record<'critical' | 'warning' | 'info', number> = { critical: 0, warning: 1, info: 2 };
    return [...data.alerts].sort((a, b) => rank[a.severity] - rank[b.severity]);
  }, [data]);

  const invFastMaxUnits = useMemo(() => {
    if (!data?.inventory.fastMovers.length) return 1;
    return Math.max(1, ...data.inventory.fastMovers.map((p) => p.units));
  }, [data]);

  const invSlowMaxUnits = useMemo(() => {
    if (!data?.inventory.slowMovers.length) return 1;
    return Math.max(1, ...data.inventory.slowMovers.map((p) => p.units));
  }, [data]);

  const deadStockPricingById = useMemo(() => {
    const m = new Map<string, AdminComprehensiveAnalytics['inventory']['pricingInsights'][number]>();
    if (!data) return m;
    for (const p of data.inventory.pricingInsights) {
      m.set(p.id, p);
    }
    return m;
  }, [data]);

  const inventoryAggregates = useMemo(() => {
    if (!data) {
      return {
        fastUnits: 0,
        fastRevenue: 0,
        slowUnits: 0,
        slowRevenue: 0,
        idleCount: 0,
        pricingCount: 0,
        discountedCount: 0,
        avgDiscountPct: null as number | null,
        topFastName: null as string | null,
        topFastUnits: 0,
      };
    }
    const inv = data.inventory;
    const fastUnits = inv.fastMovers.reduce((s, p) => s + p.units, 0);
    const fastRevenue = inv.fastMovers.reduce((s, p) => s + p.revenue, 0);
    const slowUnits = inv.slowMovers.reduce((s, p) => s + p.units, 0);
    const slowRevenue = inv.slowMovers.reduce((s, p) => s + p.revenue, 0);
    const discounts = inv.pricingInsights
      .map((p) => p.discountPct)
      .filter((n): n is number => n != null && n > 0);
    const avgDiscountPct =
      discounts.length > 0 ? discounts.reduce((a, b) => a + b, 0) / discounts.length : null;
    const topFast = inv.fastMovers[0];
    return {
      fastUnits,
      fastRevenue,
      slowUnits,
      slowRevenue,
      idleCount: inv.deadStockCandidates.length,
      pricingCount: inv.pricingInsights.length,
      discountedCount: discounts.length,
      avgDiscountPct,
      topFastName: topFast?.name ?? null,
      topFastUnits: topFast?.units ?? 0,
    };
  }, [data]);

  const salesAggregates = useMemo(() => {
    if (!data) {
      return {
        categoryRevenueSum: 0,
        regionOrderSum: 0,
        regionRevenueSum: 0,
        maxRegionRevenue: 0,
        vendorRevenueSum: 0,
        topVendorName: '—',
        topCategoryName: '—',
        topCategoryRevenue: 0,
        paymentVolumeSum: 0,
        primaryPaymentLabel: null as string | null,
        topProductsMaxUnits: 1,
        topServicesMaxBookings: 1,
      };
    }
    const { sales } = data;
    const categoryRevenueSum = sales.revenueByCategory.reduce((a, c) => a + c.revenue, 0);
    const regionOrderSum = sales.revenueByLocation.reduce((a, r) => a + r.orders, 0);
    const regionRevenueSum = sales.revenueByLocation.reduce((a, r) => a + r.revenue, 0);
    const maxRegionRevenue = Math.max(0, ...sales.revenueByLocation.map((r) => r.revenue));
    const vendorRevenueSum = sales.revenueByVendor.reduce((a, v) => a + v.revenue, 0);
    const topVendor = sales.revenueByVendor.reduce<{ name: string; revenue: number } | null>(
      (best, v) => (!best || v.revenue > best.revenue ? { name: v.vendorName, revenue: v.revenue } : best),
      null,
    );
    const topCat = sales.revenueByCategory.reduce<{ name: string; revenue: number } | null>(
      (best, c) => (!best || c.revenue > best.revenue ? { name: c.name, revenue: c.revenue } : best),
      null,
    );
    const paymentVolumeSum = sales.paymentMethodPerformance.reduce((a, p) => a + p.amount, 0);
    const primaryPay = sales.paymentMethodPerformance.reduce<{ method: string; amount: number } | null>(
      (best, p) => (!best || p.amount > best.amount ? { method: p.method, amount: p.amount } : best),
      null,
    );
    const topProductsMaxUnits = Math.max(1, ...sales.topProducts.map((p) => p.units));
    const topServicesMaxBookings = Math.max(1, ...sales.topServices.map((s) => s.bookings));
    return {
      categoryRevenueSum,
      regionOrderSum,
      regionRevenueSum,
      maxRegionRevenue,
      vendorRevenueSum,
      topVendorName: topVendor?.name ?? '—',
      topCategoryName: topCat?.name ?? '—',
      topCategoryRevenue: topCat?.revenue ?? 0,
      paymentVolumeSum,
      primaryPaymentLabel: primaryPay?.method ?? null,
      topProductsMaxUnits,
      topServicesMaxBookings,
    };
  }, [data]);

  const lastUpdatedLabel = useMemo(() => {
    if (!data) return '';
    try {
      return formatDistanceToNow(new Date(data.meta.generatedAt), { addSuffix: true });
    } catch {
      return '';
    }
  }, [data]);

  const reportsScopeSummary = useMemo(() => {
    const presetLabel =
      preset === '7d'
        ? 'Last 7 days'
        : preset === '30d'
          ? 'Last 30 days'
          : preset === '90d'
            ? 'Last 90 days'
            : preset === 'ytd'
              ? 'Year to date'
              : 'Custom range';
    let rangeLine: string;
    try {
      rangeLine = `${format(parseISO(fromStr), 'MMM d, yyyy')} – ${format(parseISO(toStr), 'MMM d, yyyy')}`;
    } catch {
      rangeLine = `${fromStr} – ${toStr}`;
    }
    const vendorLabel = !vendorId
      ? 'All vendors'
      : data?.filterOptions.vendors.find((v) => v.id === vendorId)?.name ?? 'Selected vendor';
    const productCatLabel = productCategory || 'All product categories';
    const serviceCatLabel = serviceCategory || 'All service types';
    return { presetLabel, rangeLine, vendorLabel, productCatLabel, serviceCatLabel };
  }, [data, preset, fromStr, toStr, vendorId, productCategory, serviceCategory]);

  const overviewAggregates = useMemo(() => {
    if (!data) {
      return {
        productSharePct: null as number | null,
        serviceSharePct: null as number | null,
        categoryCount: 0,
        seasonalMonths: 0,
      };
    }
    const t = data.overview.revenueTotal;
    return {
      productSharePct: t > 0 ? (data.overview.productOrderRevenue / t) * 100 : null,
      serviceSharePct: t > 0 ? (data.overview.serviceRevenue / t) * 100 : null,
      categoryCount: data.sales.revenueByCategory.length,
      seasonalMonths: data.sales.seasonalByMonth.length,
    };
  }, [data]);

  const servicesAggregates = useMemo(() => {
    if (!data) {
      return {
        bookingsTotal: 0,
        topCategoryLabel: null as string | null,
        topCategoryCount: 0,
        topServiceLabel: null as string | null,
        topServiceCount: 0,
        weightedAvgStars: null as number | null,
        reviewCount: 0,
        maxProviderRevenue: 0,
      };
    }
    const s = data.services;
    const bookingsTotal = s.bookingsByCategory.reduce((a, c) => a + c.count, 0);
    const topCat = s.bookingsByCategory[0];
    const topSvc = s.bookingsByService[0];
    let weighted = 0;
    let reviewCount = 0;
    for (const r of s.ratingsByProvider) {
      weighted += r.avgStars * r.count;
      reviewCount += r.count;
    }
    const weightedAvgStars = reviewCount > 0 ? weighted / reviewCount : null;
    const maxProviderRevenue = Math.max(0, ...s.revenueByProvider.map((p) => p.revenue));
    const c = s.cancellations;
    const maxReasonCount = Math.max(0, ...c.byReason.map((r) => r.count));
    return {
      bookingsTotal,
      topCategoryLabel: topCat?.category ?? null,
      topCategoryCount: topCat?.count ?? 0,
      topServiceLabel: topSvc?.service ?? null,
      topServiceCount: topSvc?.count ?? 0,
      weightedAvgStars,
      reviewCount,
      maxProviderRevenue,
      cancelTotal: c.total,
      cancelSearching: c.searching,
      cancelEnRoute: c.enRoute,
      cancelTopReason: c.topReason?.label ?? null,
      cancelTopReasonCount: c.topReason?.count ?? 0,
      maxReasonCount,
    };
  }, [data]);

  const financeAggregates = useMemo(() => {
    if (!data) {
      return {
        marginRevenueSum: 0,
        revenueWeightedMarginPct: null as number | null,
        topCategoryByRevenue: null as string | null,
        topCategoryRevenue: 0,
        topCategoryMarginPct: null as number | null,
        highestMarginCategory: null as string | null,
        highestMarginPct: null as number | null,
        maxCategoryRevenue: 0,
        pendingPayoutSharePct: null as number | null,
      };
    }
    const f = data.finance;
    const marginRevenueSum = f.marginByCategory.reduce((a, c) => a + c.revenue, 0);
    const revWeightedMargin =
      marginRevenueSum > 0
        ? f.marginByCategory.reduce((a, c) => a + c.marginPct * c.revenue, 0) / marginRevenueSum
        : null;
    const topRev = f.marginByCategory.reduce<{
      category: string;
      revenue: number;
      marginPct: number;
    } | null>((b, c) => (!b || c.revenue > b.revenue ? { category: c.category, revenue: c.revenue, marginPct: c.marginPct } : b), null);
    const topMargin = f.marginByCategory.reduce<{ category: string; marginPct: number } | null>(
      (b, c) => (!b || c.marginPct > b.marginPct ? { category: c.category, marginPct: c.marginPct } : b),
      null,
    );
    const maxCategoryRevenue = Math.max(0, ...f.marginByCategory.map((c) => c.revenue));
    const payoutDenom = f.payoutsPaid + f.payoutsPending;
    const pendingPayoutSharePct =
      payoutDenom > 0 ? (f.payoutsPending / payoutDenom) * 100 : null;
    return {
      marginRevenueSum,
      revenueWeightedMarginPct: revWeightedMargin,
      topCategoryByRevenue: topRev?.category ?? null,
      topCategoryRevenue: topRev?.revenue ?? 0,
      topCategoryMarginPct: topRev?.marginPct ?? null,
      highestMarginCategory: topMargin?.category ?? null,
      highestMarginPct: topMargin?.marginPct ?? null,
      maxCategoryRevenue,
      pendingPayoutSharePct,
    };
  }, [data]);

  const customersAggregates = useMemo(() => {
    if (!data) {
      return {
        newPlusReturning: 0,
        newSharePct: null as number | null,
        funnelMaxCount: 1,
        topFunnelStage: null as string | null,
        topFunnelCount: 0,
        clvSkewHint: null as string | null,
      };
    }
    const c = data.customers;
    const newPlusReturning = c.newInPeriod + c.returningInPeriod;
    const newSharePct = newPlusReturning > 0 ? (c.newInPeriod / newPlusReturning) * 100 : null;
    const funnelMaxCount = Math.max(1, ...c.funnel.map((f) => f.count));
    const topFunnel = c.funnel.reduce<{ stage: string; count: number } | null>(
      (b, f) => (!b || f.count > b.count ? { stage: f.stage, count: f.count } : b),
      null,
    );
    let clvSkewHint: string | null = null;
    if (c.medianClv > 0 && c.avgClv > 0) {
      const ratio = c.avgClv / c.medianClv;
      if (ratio >= 1.2) {
        clvSkewHint = 'Mean CLV is well above median — a concentrated set of high spenders may be driving the average.';
      } else if (ratio <= 0.83) {
        clvSkewHint = 'Median outpaces mean — more buyers sit below the average CLV; check discounting or mix.';
      }
    }
    return {
      newPlusReturning,
      newSharePct,
      funnelMaxCount,
      topFunnelStage: topFunnel?.stage ?? null,
      topFunnelCount: topFunnel?.count ?? 0,
      clvSkewHint,
    };
  }, [data]);

  const operationsAggregates = useMemo(() => {
    if (!data) {
      return {
        ticketThroughput: 0,
        openToResolvedRatio: null as number | null,
        txFailurePct: null as number | null,
        txTotal: 0,
        maxSubjectCount: 1,
        topSubjectLabel: null as string | null,
      };
    }
    const o = data.operations;
    const ticketThroughput = o.supportTicketsOpen + o.supportTicketsResolved;
    const openToResolvedRatio =
      o.supportTicketsResolved > 0 ? o.supportTicketsOpen / o.supportTicketsResolved : null;
    const txTotal = o.failedTransactions + o.succeededTransactions;
    const txFailurePct = txTotal > 0 ? (o.failedTransactions / txTotal) * 100 : null;
    const maxSubjectCount = Math.max(1, ...o.commonTicketSubjects.map((s) => s.count));
    return {
      ticketThroughput,
      openToResolvedRatio,
      txFailurePct,
      txTotal,
      maxSubjectCount,
      topSubjectLabel: o.commonTicketSubjects[0]?.subject ?? null,
    };
  }, [data]);

  const insightsAggregates = useMemo(() => {
    if (!data) {
      return {
        restockCount: 0,
        priceHintCount: 0,
        forecastToPeriodRatio: null as number | null,
      };
    }
    const rev = data.overview.revenueTotal;
    const fc = data.predictive.revenueForecastNext30d;
    return {
      restockCount: data.predictive.restockSuggestions.length,
      priceHintCount: data.predictive.priceOptimizationHints.length,
      forecastToPeriodRatio: rev > 0 ? fc / rev : null,
    };
  }, [data]);

  const resetFilters = useCallback(() => {
    setVendorId('');
    setProductCategory('');
    setServiceCategory('');
  }, []);

  if (loading && !data) {
    return <AnalyticsPageSkeleton />;
  }

  if (!data) {
    return (
      <div className="mx-auto flex min-h-[55vh] max-w-lg flex-col items-center justify-center gap-6 px-6 py-16 text-center">
        <div className={cn(analyticsSoftCardClass, 'border-destructive/25 bg-destructive/5 p-5 text-destructive')}>
          <AlertTriangle className="mx-auto h-8 w-8" />
        </div>
        <div className="space-y-2">
          <p className="text-lg font-semibold tracking-tight text-foreground">Couldn&apos;t load analytics</p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {error ?? 'No data returned. Verify Supabase connectivity and try again.'}
          </p>
        </div>
        <Button type="button" onClick={() => load()}>
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div
      className="relative mx-auto max-w-[1400px] space-y-4 px-3 py-4 sm:space-y-5 sm:px-5 md:space-y-6 md:px-8 md:py-8 print:p-4"
      id="admin-analytics-root"
    >
      {error && data ? (
        <div
          role="alert"
          className="no-print flex flex-col gap-3 rounded-2xl border border-amber-200/80 bg-amber-50 px-4 py-3 shadow-[var(--admin-shadow-sm)] sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-foreground">
            {error} Showing the last successful load. Adjust filters or retry.
          </p>
          <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={() => load()}>
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
        </div>
      ) : null}

      <div className="no-print space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl space-y-1.5">
            <h1 className="text-[1.5rem] font-semibold tracking-tight text-[var(--admin-navy)] md:text-[1.7rem]">
              Analytics
            </h1>
            <p className="hidden max-w-xl text-sm leading-relaxed text-muted-foreground sm:block">
              Revenue, health, and alerts.
            </p>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                Live · {lastUpdatedLabel}
              </span>
              {refreshing ? (
                <span className="inline-flex items-center gap-1 text-primary">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  Refreshing
                </span>
              ) : null}
              {autoRefresh ? <span>Auto-refresh on</span> : null}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => load()} disabled={refreshing}>
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
              Refresh
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={() => downloadAnalyticsCsv(data)}>
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Print
            </Button>
          </div>
        </div>

        <div className="sticky top-14 z-10 space-y-3 rounded-2xl border border-primary/20 bg-[color-mix(in_oklch,var(--primary)_5%,white)] p-2.5 shadow-[var(--admin-shadow-sm)] backdrop-blur-md sm:p-4 md:static md:top-0">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Period</p>
              <RangeSelector
                value={preset}
                onChange={(v) => setPreset(v as typeof preset)}
                className="w-full max-w-full sm:max-w-xl"
                options={[
                  { value: '7d', label: '7D' },
                  { value: '30d', label: '30D' },
                  { value: '90d', label: '90D' },
                  { value: 'ytd', label: 'YTD' },
                  { value: 'custom', label: 'Custom' },
                ]}
                ariaLabel="Date range preset"
              />
              {preset === 'custom' ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  <Input
                    id="analytics-from"
                    type="date"
                    aria-label="From date"
                    value={fromStr}
                    onChange={(e) => {
                      setPreset('custom');
                      setFromStr(e.target.value);
                    }}
                    className="h-9 w-[10.5rem]"
                  />
                  <Input
                    id="analytics-to"
                    type="date"
                    aria-label="To date"
                    value={toStr}
                    onChange={(e) => {
                      setPreset('custom');
                      setToStr(e.target.value);
                    }}
                    className="h-9 w-[10.5rem]"
                  />
                </div>
              ) : null}
            </div>
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <Button
                type="button"
                variant={filtersOpen || activeFilterCount > 0 ? 'secondary' : 'outline'}
                size="sm"
                className="h-9 min-h-9 shrink-0 gap-1.5 touch-manipulation"
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen((o) => !o)}
              >
                <Filter className="h-3.5 w-3.5" />
                Filters
                {activeFilterCount > 0 ? (
                  <Badge variant="secondary" className="h-5 min-w-5 px-1.5 text-[10px] tabular-nums">
                    {activeFilterCount}
                  </Badge>
                ) : null}
                <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', filtersOpen && 'rotate-180')} />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-9 min-h-9 shrink-0 touch-manipulation"
                onClick={resetFilters}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            </div>
          </div>

          {filtersOpen ? (
            <div className="space-y-4 border-t border-border/60 pt-3">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Vendor
                  </Label>
                  <Select
                    value={vendorId || '__all_vendors__'}
                    onValueChange={(v) => setVendorId(v === '__all_vendors__' ? '' : v)}
                  >
                    <SelectTrigger className="h-9 w-full">
                      <SelectValue placeholder="All vendors" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all_vendors__">All vendors</SelectItem>
                      {data.filterOptions.vendors.map((v) => (
                        <SelectItem key={v.id} value={v.id}>
                          {v.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Product category
                  </Label>
                  <Select
                    value={productCategory || '__all_pc__'}
                    onValueChange={(v) => setProductCategory(v === '__all_pc__' ? '' : v)}
                  >
                    <SelectTrigger className="h-9 w-full">
                      <SelectValue placeholder="All categories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all_pc__">All categories</SelectItem>
                      {data.filterOptions.productCategories.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Service type
                  </Label>
                  <Select
                    value={serviceCategory || '__all_sc__'}
                    onValueChange={(v) => setServiceCategory(v === '__all_sc__' ? '' : v)}
                  >
                    <SelectTrigger className="h-9 w-full">
                      <SelectValue placeholder="All service categories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all_sc__">All service categories</SelectItem>
                      {data.filterOptions.serviceCategories.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="analytics-auto-refresh"
                    checked={autoRefresh}
                    onCheckedChange={(c) => setAutoRefresh(c === true)}
                  />
                  <Label htmlFor="analytics-auto-refresh" className="cursor-pointer text-sm font-normal">
                    Auto-refresh every 60s
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="analytics-compare"
                    checked={compareMode}
                    onCheckedChange={(c) => setCompareMode(c === true)}
                  />
                  <Label htmlFor="analytics-compare" className="cursor-pointer text-sm font-normal">
                    Comparison charts in Visuals
                  </Label>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {data.meta.dataNotes.length > 0 ? (
          <details className="no-print rounded-2xl border border-border/70 bg-card px-4 py-3 shadow-[var(--admin-shadow-sm)]">
            <summary className="cursor-pointer list-none text-sm font-medium text-[var(--admin-navy)] [&::-webkit-details-marker]:hidden">
              <span className="inline-flex items-center gap-2">
                Data assumptions & limits
                <Badge variant="secondary" className="h-5 rounded-full px-1.5 text-[10px] tabular-nums">
                  {data.meta.dataNotes.length}
                </Badge>
              </span>
            </summary>
            <ul className="mt-2 list-inside list-disc space-y-1 pl-1 text-xs text-muted-foreground">
              {data.meta.dataNotes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as AnalyticsTabValue)}
        className="gap-5 print:hidden"
      >
        <div className="no-print sticky top-14 z-[9] space-y-2 bg-background/80 pb-2 pt-1 backdrop-blur-md md:static md:top-0 md:bg-transparent md:backdrop-blur-none">
          <div className="-mx-1 overflow-x-auto [scrollbar-width:thin]">
            <div
              role="tablist"
              aria-label="Analytics groups"
              className="inline-flex h-auto min-h-10 w-max max-w-none flex-nowrap gap-1 rounded-2xl border border-border/70 bg-muted/50 p-1"
            >
              {ANALYTICS_GROUPS.map((group) => {
                const GroupIcon = group.icon;
                const selected = primaryGroup === group.id;
                const showAlertBadge = group.id === 'health' && alertStats.total > 0;
                return (
                  <button
                    key={group.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => selectGroup(group.id)}
                    className={cn(
                      'inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-200 touch-manipulation',
                      selected
                        ? group.activeClass
                        : 'text-muted-foreground hover:bg-card/80 hover:text-foreground',
                    )}
                  >
                    <GroupIcon
                      className={cn('h-3.5 w-3.5 shrink-0', selected ? group.iconClass : 'opacity-80')}
                      aria-hidden
                    />
                    {group.label}
                    {showAlertBadge ? (
                      <Badge
                        variant={alertStats.critical > 0 ? 'destructive' : 'secondary'}
                        className="ml-0.5 h-5 min-w-5 px-1.5 text-[10px] font-bold tabular-nums"
                      >
                        {alertStats.total}
                      </Badge>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {activeGroup.id !== 'overview' ? (
            <div className="-mx-1 overflow-x-auto [scrollbar-width:thin]">
              <div
                role="tablist"
                aria-label={`${activeGroup.label} sections`}
                className="inline-flex w-max flex-nowrap gap-1"
              >
                {activeGroup.tabs.map((tab) => {
                  const selected = activeTab === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveTab(tab.value)}
                      className={cn(
                        'min-h-9 shrink-0 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-200 touch-manipulation',
                        selected
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                    >
                      {tab.label}
                      {tab.value === 'alerts' && alertStats.total > 0 ? (
                        <span className="ml-1.5 tabular-nums text-[11px] opacity-80">{alertStats.total}</span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        {/* Hidden list keeps Radix TabsContent mounting; primary/secondary buttons drive value */}
        <TabsList className="sr-only" aria-hidden>
          {ANALYTICS_GROUPS.flatMap((g) => g.tabs).map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview" className="space-y-5 focus-visible:outline-none">
          <div className="hidden flex-wrap gap-2 sm:flex">
            <Badge
              variant="secondary"
              className="max-w-full gap-1 border-primary/25 bg-primary/10 font-normal text-primary"
            >
              <Clock className="h-3 w-3 shrink-0 opacity-70" aria-hidden />
              <span className="truncate">Updated {lastUpdatedLabel || '—'}</span>
            </Badge>
            <Badge
              variant="secondary"
              className="max-w-full gap-1 border-[color-mix(in_oklch,var(--admin-lavender)_35%,transparent)] bg-[color-mix(in_oklch,var(--admin-lavender)_14%,white)] font-normal text-[oklch(0.4_0.08_300)]"
            >
              <Tag className="h-3 w-3 shrink-0 opacity-70" aria-hidden />
              <span className="truncate">
                Top category · {salesAggregates.topCategoryName}
                {salesAggregates.topCategoryRevenue > 0
                  ? ` (${formatUgx(salesAggregates.topCategoryRevenue)})`
                  : ''}
              </span>
            </Badge>
            {overviewAggregates.productSharePct != null && overviewAggregates.serviceSharePct != null ? (
              <Badge
                variant="secondary"
                className="max-w-full gap-1 border-[color-mix(in_oklch,var(--admin-turquoise)_35%,transparent)] bg-[color-mix(in_oklch,var(--admin-turquoise)_14%,white)] font-normal text-[oklch(0.38_0.08_210)]"
              >
                <PieChartIconLucide className="h-3 w-3 shrink-0 opacity-70" aria-hidden />
                <span className="truncate">
                  Mix · Products {overviewAggregates.productSharePct.toFixed(0)}% · Services{' '}
                  {overviewAggregates.serviceSharePct.toFixed(0)}%
                </span>
              </Badge>
            ) : null}
            {data.overview.revenueMomPct != null ? (
              <Badge
                variant="secondary"
                className={cn(
                  'max-w-full gap-1 font-normal',
                  data.overview.revenueMomPct >= 0
                    ? 'border-emerald-500/30 bg-emerald-500/8 text-emerald-900 dark:text-emerald-100'
                    : 'border-rose-500/30 bg-rose-500/8 text-rose-900 dark:text-rose-100',
                )}
              >
                {data.overview.revenueMomPct >= 0 ? (
                  <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden />
                ) : (
                  <ArrowDownRight className="h-3 w-3 shrink-0" aria-hidden />
                )}
                <span className="truncate">
                  Rev. {Math.abs(data.overview.revenueMomPct).toFixed(1)}% vs prior period
                </span>
              </Badge>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
            <AnalyticsMetricCard
              label="Total revenue"
              value={formatUgx(data.overview.revenueTotal)}
              sub={`Products ${formatUgx(data.overview.productOrderRevenue)} · Services ${formatUgx(data.overview.serviceRevenue)}`}
              icon={DollarSign}
              accent="primary"
              trend={
                data.overview.revenueMomPct != null
                  ? { pct: data.overview.revenueMomPct, label: 'vs prior period' }
                  : undefined
              }
            />
            <AnalyticsMetricCard
              label="Orders & payments"
              value={(data.overview.productOrdersCount + data.overview.servicePaymentsCount).toLocaleString()}
              sub={`${data.overview.productOrdersCount.toLocaleString()} product · ${data.overview.servicePaymentsCount.toLocaleString()} service`}
              icon={ShoppingCart}
              accent="emerald"
            />
            <AnalyticsMetricCard
              label="Net profit (est.)"
              value={formatUgx(data.overview.netProfitEstimate)}
              sub={`Gross ${formatUgx(data.overview.grossProfitEstimate)} · Fees ${formatUgx(data.overview.platformCommissionEstimate)}`}
              icon={TrendingUp}
              accent="amber"
            />
            <AnalyticsMetricCard
              label="Average order value"
              value={formatUgx(data.overview.averageOrderValue)}
              sub={`${data.overview.payingCustomersCount.toLocaleString()} paying customers`}
              icon={BarChart3}
              accent="sky"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-5">
            <SectionCard
              title="Revenue trend"
              description="Monthly totals this window"
              className="lg:col-span-3"
            >
              {data.sales.seasonalByMonth.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No monthly revenue points in this window.</p>
              ) : (
                <div className="h-[220px] w-full min-w-0 sm:h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.sales.seasonalByMonth} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        tickFormatter={(v) => (typeof v === 'number' && v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : `${v}`)}
                      />
                      <Tooltip formatter={(v: number) => formatUgx(v)} cursor={{ stroke: 'hsl(var(--muted-foreground) / 0.35)' }} />
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke={COLORS[0]}
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: COLORS[0], strokeWidth: 2, stroke: 'hsl(var(--card))' }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SectionCard>
            <SectionCard
              title="Revenue by category"
              description="Mix across categories"
              className="lg:col-span-2"
            >
              {data.sales.revenueByCategory.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No category revenue in this window.</p>
              ) : (
                <div className="h-[220px] w-full min-w-0 sm:h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.sales.revenueByCategory}
                      margin={{ top: 8, right: 8, left: 0, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 10 }}
                        tickFormatter={(v: string) => (v.length > 10 ? `${v.slice(0, 10)}…` : v)}
                        interval={0}
                      />
                      <YAxis
                        tick={{ fontSize: 10 }}
                        width={36}
                        tickFormatter={(v) => (typeof v === 'number' && v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : `${v}`)}
                      />
                      <Tooltip formatter={(v: number) => formatUgx(v)} cursor={{ fill: 'hsl(var(--muted) / 0.35)' }} />
                      <Bar dataKey="revenue" radius={[10, 10, 0, 0]} maxBarSize={44}>
                        {data.sales.revenueByCategory.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SectionCard>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div
              className={cn(
                analyticsStatTileClass,
                'space-y-1 border-[color-mix(in_oklch,var(--admin-lavender)_40%,transparent)] bg-[color-mix(in_oklch,var(--admin-lavender)_12%,white)]',
              )}
            >
              <p className="text-[12px] font-medium text-[oklch(0.42_0.08_300)]">Commission (est.)</p>
              <p className="text-lg font-semibold tabular-nums text-[var(--admin-navy)]">
                {formatUgx(data.overview.platformCommissionEstimate)}
              </p>
            </div>
            <div
              className={cn(
                analyticsStatTileClass,
                'space-y-1 border-[color-mix(in_oklch,var(--admin-turquoise)_40%,transparent)] bg-[color-mix(in_oklch,var(--admin-turquoise)_12%,white)]',
              )}
            >
              <p className="text-[12px] font-medium text-[oklch(0.4_0.08_210)]">Active vendors</p>
              <p className="text-lg font-semibold tabular-nums text-[var(--admin-navy)]">
                {data.overview.activeVendors.toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground">
                {data.overview.activeServiceProviders.toLocaleString()} service providers
              </p>
            </div>
            <div
              className={cn(
                analyticsStatTileClass,
                'space-y-1 border-[color-mix(in_oklch,var(--admin-orange)_40%,transparent)] bg-[color-mix(in_oklch,var(--admin-orange)_12%,white)]',
              )}
            >
              <p className="text-[12px] font-medium text-[oklch(0.45_0.1_55)]">Conversion</p>
              <p className="text-lg font-semibold tabular-nums text-[var(--admin-navy)]">
                {data.overview.conversionRate != null ? `${data.overview.conversionRate.toFixed(1)}%` : '—'}
              </p>
              <p className="line-clamp-2 text-xs text-muted-foreground">{data.overview.conversionNote}</p>
            </div>
            <div
              className={cn(
                analyticsStatTileClass,
                'space-y-1 border-[color-mix(in_oklch,var(--admin-mint)_40%,transparent)] bg-[color-mix(in_oklch,var(--admin-mint)_12%,white)]',
              )}
            >
              <p className="text-[12px] font-medium text-[oklch(0.4_0.08_170)]">YoY revenue</p>
              <p
                className={cn(
                  'text-lg font-semibold tabular-nums',
                  data.overview.revenueYoyPct == null
                    ? 'text-[var(--admin-navy)]'
                    : data.overview.revenueYoyPct >= 0
                      ? 'text-[oklch(0.38_0.1_170)]'
                      : 'text-[oklch(0.45_0.14_30)]',
                )}
              >
                {data.overview.revenueYoyPct == null
                  ? '—'
                  : `${data.overview.revenueYoyPct >= 0 ? '+' : ''}${data.overview.revenueYoyPct.toFixed(1)}%`}
              </p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-5">
            <SectionCard
              title="Needs attention"
              description={
                alertStats.total > 0
                  ? `${alertStats.total} open alert${alertStats.total === 1 ? '' : 's'}`
                  : 'No alerts in scope'
              }
              className="lg:col-span-2 border-[color-mix(in_oklch,var(--admin-coral)_35%,transparent)] bg-[color-mix(in_oklch,var(--admin-coral)_6%,white)]"
              action={
                <Button type="button" variant="outline" size="sm" className="h-8" onClick={() => setActiveTab('alerts')}>
                  Open alerts
                </Button>
              }
            >
              {sortedAlerts.length === 0 ? (
                <div className="flex items-center gap-3 rounded-xl border border-[color-mix(in_oklch,var(--admin-mint)_35%,transparent)] bg-[color-mix(in_oklch,var(--admin-mint)_14%,white)] px-3 py-3">
                  <span className={cn('flex h-9 w-9 items-center justify-center', analyticsIconWellMintClass)}>
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <p className="text-sm text-[oklch(0.36_0.08_170)]">All clear — nothing urgent right now.</p>
                </div>
              ) : (
                <ul className="space-y-2">
                  {sortedAlerts.slice(0, 4).map((alert, idx) => (
                    <li
                      key={`${alert.severity}-${alert.title}-${idx}`}
                      className={cn(
                        'flex items-start gap-2.5 rounded-xl border px-3 py-2.5',
                        alert.severity === 'critical'
                          ? 'border-[color-mix(in_oklch,var(--admin-coral)_45%,transparent)] bg-[color-mix(in_oklch,var(--admin-coral)_14%,white)]'
                          : alert.severity === 'warning'
                            ? 'border-[color-mix(in_oklch,var(--admin-orange)_45%,transparent)] bg-[color-mix(in_oklch,var(--admin-orange)_14%,white)]'
                            : 'border-[color-mix(in_oklch,var(--admin-turquoise)_35%,transparent)] bg-[color-mix(in_oklch,var(--admin-turquoise)_10%,white)]',
                      )}
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center',
                          alert.severity === 'critical' || alert.severity === 'warning'
                            ? analyticsIconWellCoralClass
                            : analyticsIconWellMutedClass,
                        )}
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--admin-navy)]">{alert.title}</p>
                        <p className="line-clamp-2 text-xs text-muted-foreground">{alert.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-3">
              {(
                [
                  {
                    group: 'commerce' as const,
                    title: 'Commerce',
                    hint: 'Sales, orders, inventory',
                    icon: ShoppingCart,
                    cardClass:
                      'border-[color-mix(in_oklch,var(--admin-turquoise)_40%,transparent)] bg-[color-mix(in_oklch,var(--admin-turquoise)_10%,white)]',
                    well: 'rounded-xl bg-[color-mix(in_oklch,var(--admin-turquoise)_32%,white)] text-[oklch(0.36_0.1_210)]',
                  },
                  {
                    group: 'people' as const,
                    title: 'People',
                    hint: 'Customers, vendors, services',
                    icon: Users,
                    cardClass:
                      'border-[color-mix(in_oklch,var(--admin-lavender)_40%,transparent)] bg-[color-mix(in_oklch,var(--admin-lavender)_10%,white)]',
                    well: analyticsIconWellLavenderClass,
                  },
                  {
                    group: 'money' as const,
                    title: 'Money',
                    hint: 'Finance & marketing',
                    icon: Landmark,
                    cardClass:
                      'border-[color-mix(in_oklch,var(--admin-orange)_40%,transparent)] bg-[color-mix(in_oklch,var(--admin-orange)_10%,white)]',
                    well: 'rounded-xl bg-[color-mix(in_oklch,var(--admin-orange)_32%,white)] text-[oklch(0.42_0.12_55)]',
                  },
                  {
                    group: 'health' as const,
                    title: 'Health',
                    hint: 'Ops, alerts, insights',
                    icon: Activity,
                    cardClass:
                      'border-[color-mix(in_oklch,var(--admin-coral)_40%,transparent)] bg-[color-mix(in_oklch,var(--admin-coral)_8%,white)]',
                    well: analyticsIconWellCoralClass,
                  },
                ] as const
              ).map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.group}
                    type="button"
                    onClick={() => selectGroup(card.group)}
                    className={cn(
                      analyticsSoftCardHoverClass,
                      'flex items-start gap-3 p-4 text-left',
                      card.cardClass,
                    )}
                  >
                    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center', card.well)}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-[var(--admin-navy)]">{card.title}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{card.hint}</span>
                    </span>
                    <ArrowUpRight className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" />
                  </button>
                );
              })}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="sales" className="space-y-8 focus-visible:outline-none">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div
              className={cn(
                analyticsStatTileClass,
                'border-[color-mix(in_oklch,var(--admin-lavender)_40%,transparent)] bg-[color-mix(in_oklch,var(--admin-lavender)_12%,white)]',
              )}
            >
              <div className="flex items-center gap-2 text-[oklch(0.4_0.1_300)]">
                <DollarSign className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Category revenue</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-[var(--admin-navy)]">
                {formatUgx(salesAggregates.categoryRevenueSum)}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Platform total {formatUgx(data.overview.revenueTotal)}
              </p>
            </div>
            <div
              className={cn(
                analyticsStatTileClass,
                'border-[color-mix(in_oklch,var(--admin-mint)_40%,transparent)] bg-[color-mix(in_oklch,var(--admin-mint)_12%,white)]',
              )}
            >
              <div className="flex items-center gap-2 text-[oklch(0.38_0.1_170)]">
                <Globe className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Ship-to orders</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-[var(--admin-navy)]">
                {salesAggregates.regionOrderSum.toLocaleString()}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {salesAggregates.regionOrderSum > 0
                  ? `~${formatUgx(salesAggregates.regionRevenueSum / salesAggregates.regionOrderSum)} per order`
                  : 'Regional orders below'}
              </p>
            </div>
            <div
              className={cn(
                analyticsStatTileClass,
                'border-[color-mix(in_oklch,var(--admin-orange)_40%,transparent)] bg-[color-mix(in_oklch,var(--admin-orange)_12%,white)]',
              )}
            >
              <div className="flex items-center gap-2 text-[oklch(0.42_0.12_55)]">
                <CreditCard className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Payment capture</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-[var(--admin-navy)]">
                {formatUgx(salesAggregates.paymentVolumeSum)}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {data.sales.paymentMethodPerformance.length === 0
                  ? 'No payments in window'
                  : `${data.sales.paymentMethodPerformance.length} methods · ${salesAggregates.primaryPaymentLabel ?? '—'}`}
              </p>
            </div>
            <div
              className={cn(
                analyticsStatTileClass,
                'border-[color-mix(in_oklch,var(--admin-turquoise)_40%,transparent)] bg-[color-mix(in_oklch,var(--admin-turquoise)_12%,white)]',
              )}
            >
              <div className="flex items-center gap-2 text-[oklch(0.38_0.1_210)]">
                <Trophy className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Vendor share (top 8)</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-[var(--admin-navy)]">
                {salesAggregates.vendorRevenueSum > 0
                  ? `${Math.min(100, Math.round((data.sales.revenueByVendor.slice(0, 8).reduce((a, v) => a + v.revenue, 0) / salesAggregates.vendorRevenueSum) * 100))}%`
                  : '—'}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Top-8 vendor revenue share</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard title="Top vendors by revenue" description="Top eight sellers">
              {data.sales.revenueByVendor.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No vendor revenue in this window.</p>
              ) : (
                <div className="h-[300px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.sales.revenueByVendor.slice(0, 8)}
                      layout="vertical"
                      margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : `${v}`)} />
                      <YAxis
                        type="category"
                        dataKey="vendorName"
                        width={128}
                        tick={{ fontSize: 10 }}
                        tickFormatter={(v: string) => (v.length > 18 ? `${v.slice(0, 18)}…` : v)}
                      />
                      <Tooltip formatter={(v: number) => formatUgx(v)} cursor={{ fill: 'hsl(var(--muted) / 0.35)' }} />
                      <Bar dataKey="revenue" fill="#8b5cf6" radius={[0, 6, 6, 0]} maxBarSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SectionCard>
            <SectionCard
              title="Payment method performance"
              description="Volume by payment method"
            >
              {data.sales.paymentMethodPerformance.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  No in-memory payment rows in this window.
                </p>
              ) : (
                <div className="h-[300px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                      <Pie
                        data={data.sales.paymentMethodPerformance.map((p) => ({
                          name: p.method,
                          value: p.amount,
                        }))}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="46%"
                        innerRadius={44}
                        outerRadius={88}
                        paddingAngle={2}
                        label={({ percent }) => `${((percent ?? 0) * 100).toFixed(0)}%`}
                        labelLine={false}
                      >
                        {data.sales.paymentMethodPerformance.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="hsl(var(--card))" strokeWidth={2} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: number) => formatUgx(Number(v))} />
                      <Legend
                        verticalAlign="bottom"
                        height={36}
                        formatter={(value) => <span className="text-xs text-foreground">{value}</span>}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SectionCard>
          </div>

          <SectionCard
            title="Revenue by location"
            description="Orders and revenue by region"
            contentClassName={data.sales.revenueByLocation.length === 0 ? undefined : 'p-0'}
          >
            {data.sales.revenueByLocation.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No regional orders in this window.</p>
            ) : (
              <div className="overflow-x-auto [scrollbar-width:thin]">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-border/80 hover:bg-transparent">
                      <TableHead className="bg-muted/20 pl-5">Region</TableHead>
                      <TableHead className="hidden bg-muted/20 md:table-cell">Mix</TableHead>
                      <TableHead className="bg-muted/20 text-right tabular-nums">Orders</TableHead>
                      <TableHead className="bg-muted/20 pr-5 text-right tabular-nums">Revenue</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.sales.revenueByLocation.map((r) => {
                      const mixPct =
                        salesAggregates.maxRegionRevenue > 0
                          ? Math.round((r.revenue / salesAggregates.maxRegionRevenue) * 100)
                          : 0;
                      return (
                        <TableRow key={r.region} className="border-border/50 transition-colors hover:bg-muted/25">
                          <TableCell className="max-w-[12rem] pl-5 font-medium">
                            <span className="line-clamp-2">{r.region}</span>
                          </TableCell>
                          <TableCell className="hidden w-[min(32%,14rem)] md:table-cell">
                            <div
                              className="h-2 overflow-hidden rounded-full bg-muted"
                              title={`${mixPct}% of strongest region`}
                            >
                              <div
                                className="h-full rounded-full bg-primary/75 transition-[width]"
                                style={{ width: `${Math.max(8, mixPct)}%` }}
                              />
                            </div>
                          </TableCell>
                          <TableCell className="text-right tabular-nums text-muted-foreground">{r.orders}</TableCell>
                          <TableCell className="pr-5 text-right text-sm font-semibold tabular-nums text-foreground">
                            {formatUgx(r.revenue)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </SectionCard>

          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard
              title="Top products"
              description="Top SKUs by units and revenue"
              contentClassName="p-0"
            >
              {data.sales.topProducts.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-muted-foreground">No product sales in this window.</p>
              ) : (
                <ul className="max-h-[min(26rem,58vh)] divide-y divide-border/60 overflow-y-auto overscroll-contain px-5 text-sm [scrollbar-width:thin]">
                  {data.sales.topProducts.slice(0, 8).map((p, i) => (
                    <InventoryVelocityRow
                      key={p.id}
                      rank={i + 1}
                      name={p.name}
                      units={p.units}
                      revenue={p.revenue}
                      maxUnits={salesAggregates.topProductsMaxUnits}
                      barClassName="bg-violet-500/85 dark:bg-violet-400/80"
                    />
                  ))}
                </ul>
              )}
            </SectionCard>
            <SectionCard
              title="Top services"
              description="Top services by bookings"
              contentClassName="p-0"
            >
              {data.sales.topServices.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-muted-foreground">
                  No service revenue in this window.
                </p>
              ) : (
                <ul className="max-h-[min(26rem,58vh)] divide-y divide-border/60 overflow-y-auto overscroll-contain px-5 text-sm [scrollbar-width:thin]">
                  {data.sales.topServices.slice(0, 8).map((s, i) => (
                    <InventoryVelocityRow
                      key={s.name}
                      rank={i + 1}
                      name={s.name}
                      units={s.bookings}
                      revenue={s.revenue}
                      maxUnits={salesAggregates.topServicesMaxBookings}
                      barClassName="bg-sky-500/85 dark:bg-sky-400/75"
                      metricLabel="bookings"
                    />
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
        </TabsContent>

        <TabsContent value="inventory" className="space-y-8 focus-visible:outline-none">
          <div className="no-print flex justify-end">
            <Button type="button" variant="outline" size="sm" className="h-10 shrink-0" asChild>
              <Link href="/admin/products">
                <Package className="h-3.5 w-3.5" />
                Open catalog
              </Link>
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <AnalyticsMetricCard
              label="Fast-mover units"
              value={inventoryAggregates.fastUnits.toLocaleString()}
              sub={`${data.inventory.fastMovers.length} SKUs · ${formatUgx(inventoryAggregates.fastRevenue)}`}
              icon={TrendingUp}
              accent="emerald"
            />
            <AnalyticsMetricCard
              label="Slow-mover units"
              value={inventoryAggregates.slowUnits.toLocaleString()}
              sub={`${data.inventory.slowMovers.length} SKUs · ${formatUgx(inventoryAggregates.slowRevenue)}`}
              icon={TrendingDown}
              accent="amber"
            />
            <AnalyticsMetricCard
              label="Idle listings"
              value={inventoryAggregates.idleCount.toLocaleString()}
              sub="Published SKUs with zero units in period"
              icon={AlertTriangle}
            />
            <AnalyticsMetricCard
              label="Avg. discount"
              value={
                inventoryAggregates.avgDiscountPct != null
                  ? `${inventoryAggregates.avgDiscountPct.toFixed(0)}%`
                  : '—'
              }
              sub={
                inventoryAggregates.discountedCount > 0
                  ? `${inventoryAggregates.discountedCount} of ${inventoryAggregates.pricingCount} priced SKUs on promo`
                  : `${inventoryAggregates.pricingCount} pricing rows in sample`
              }
              icon={Percent}
              accent="amber"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard
              title="Fast movers"
              description="Fastest-moving SKUs"
              contentClassName="p-0"
            >
              <InventorySkuTable
                rows={data.inventory.fastMovers}
                maxUnits={invFastMaxUnits}
                empty="No fast movers for these filters. Widen the date range or product category."
                barClassName="bg-primary"
              />
            </SectionCard>
            <SectionCard
              title="Slow movers"
              description="Slow sellers still moving"
              contentClassName="p-0"
            >
              <InventorySkuTable
                rows={data.inventory.slowMovers}
                maxUnits={invSlowMaxUnits}
                empty="No slow movers surfaced. Try another period or vendor scope."
                barClassName="bg-accent"
              />
            </SectionCard>
          </div>

          <SectionCard
            title="Idle published listings"
            description="Published SKUs with zero sales"
            contentClassName="p-5"
          >
            <NoSalesListingsExplorer
              items={data.inventory.deadStockCandidates}
              pricingByProductId={deadStockPricingById}
            />
          </SectionCard>

          <SectionCard
            title="Shelf pricing"
            description="Shelf and promo pricing"
            contentClassName={data.inventory.pricingInsights.length === 0 ? undefined : 'p-0'}
          >
            {data.inventory.pricingInsights.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No pricing rows for the current filter set.
              </p>
            ) : (
              <div className="overflow-x-auto [scrollbar-width:thin]">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-border/80 hover:bg-transparent">
                      <TableHead className="min-w-44 bg-muted/20 pl-5">Product</TableHead>
                      <TableHead className="bg-muted/20 text-right tabular-nums">Shelf</TableHead>
                      <TableHead className="hidden bg-muted/20 text-right tabular-nums md:table-cell">
                        Compare at
                      </TableHead>
                      <TableHead className="bg-muted/20 pr-5 text-right">Discount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.inventory.pricingInsights.map((p) => (
                      <TableRow key={p.id} className="border-border/50 hover:bg-muted/25">
                        <TableCell className="max-w-[20rem] pl-5 font-medium">
                          <span className="line-clamp-2">{p.name}</span>
                        </TableCell>
                        <TableCell className="text-right text-sm font-semibold tabular-nums">
                          {formatUgx(p.price)}
                        </TableCell>
                        <TableCell className="hidden text-right tabular-nums text-muted-foreground md:table-cell">
                          {p.compareAt != null ? formatUgx(p.compareAt) : '—'}
                        </TableCell>
                        <TableCell className="pr-5 text-right">
                          {p.discountPct != null && p.discountPct > 0 ? (
                            <div className="ml-auto flex max-w-[8rem] flex-col items-end gap-1">
                              <span className="text-xs font-semibold tabular-nums text-amber-800 dark:text-amber-300">
                                {p.discountPct}% off
                              </span>
                              <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                                <div
                                  className="h-full rounded-full bg-accent"
                                  style={{ width: `${Math.min(100, Math.max(8, p.discountPct))}%` }}
                                />
                              </div>
                            </div>
                          ) : p.discountPct === 0 ? (
                            <span className="text-xs text-muted-foreground">List</span>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </SectionCard>

          <p className="text-xs leading-relaxed text-muted-foreground">{data.inventory.stockNote}</p>
        </TabsContent>

        <TabsContent value="services" className="space-y-8 focus-visible:outline-none">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className={analyticsStatTileClass}>
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Completion rate</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {(data.services.completionRate * 100).toFixed(1)}%
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Completed in period</p>
            </div>
            <div className={analyticsStatTileClass}>
              <div
                className={cn(
                  'flex items-center gap-2',
                  data.services.cancellationRate > 0.2
                    ? 'text-rose-700 dark:text-rose-400'
                    : 'text-amber-800 dark:text-amber-400',
                )}
              >
                <XCircle className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Cancellation rate</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {(data.services.cancellationRate * 100).toFixed(1)}%
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {data.services.cancellations.total.toLocaleString()} cancelled
                {data.services.cancellations.searching + data.services.cancellations.enRoute > 0
                  ? ` · ${data.services.cancellations.searching} search · ${data.services.cancellations.enRoute} match`
                  : ''}
              </p>
            </div>
            <div className={analyticsStatTileClass}>
              <div className="flex items-center gap-2 text-violet-800 dark:text-violet-300">
                <Timer className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Avg. service time</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {data.services.avgCompletionMinutes != null
                  ? `${data.services.avgCompletionMinutes.toFixed(0)} min`
                  : '—'}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">When timestamps available</p>
            </div>
            <div className={analyticsStatTileClass}>
              <div className="flex items-center gap-2 text-sky-800 dark:text-sky-300">
                <ClipboardList className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Booking volume</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {servicesAggregates.bookingsTotal.toLocaleString()}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {data.overview.servicePaymentsCount.toLocaleString()} payments ·{' '}
                {data.services.bookingsByCategory.length} categories
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard
              title="Bookings by category"
              description="Bookings by category (top 10)"
            >
              {data.services.bookingsByCategory.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No service bookings in this window.</p>
              ) : (
                <div className="h-[280px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.services.bookingsByCategory.slice(0, 10)}
                      margin={{ top: 8, right: 12, left: 4, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" vertical={false} />
                      <XAxis
                        dataKey="category"
                        tick={{ fontSize: 10 }}
                        tickFormatter={(v: string) => (v.length > 12 ? `${v.slice(0, 12)}…` : v)}
                        interval={0}
                      />
                      <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                      <Tooltip
                        formatter={(v: number) => [`${v} bookings`, 'Count']}
                        cursor={{ fill: 'hsl(var(--muted) / 0.35)' }}
                      />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={48}>
                        {data.services.bookingsByCategory.slice(0, 10).map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SectionCard>
            <SectionCard
              title="Provider ratings"
              description="Provider stars and reviews"
              contentClassName={data.services.ratingsByProvider.length === 0 ? undefined : 'p-0'}
            >
              {data.services.ratingsByProvider.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No ratings in this window.</p>
              ) : (
                <ul className="max-h-[min(24rem,55vh)] divide-y divide-border/60 overflow-y-auto overscroll-contain px-5 text-sm [scrollbar-width:thin]">
                  {data.services.ratingsByProvider.slice(0, 12).map((r, i) => {
                    const starPct = Math.max(6, Math.round((r.avgStars / 5) * 100));
                    return (
                      <li
                        key={r.providerId}
                        className="flex flex-col gap-3 py-3.5 first:pt-3 last:pb-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-muted/80 text-xs font-bold tabular-nums text-muted-foreground"
                            aria-hidden
                          >
                            {i + 1}
                          </span>
                          <div className="min-w-0 flex-1 space-y-2">
                            <p className="break-all font-mono text-xs leading-snug text-foreground">{r.providerId}</p>
                            <div
                              className="h-1.5 overflow-hidden rounded-full bg-muted"
                              title={`${r.avgStars.toFixed(1)} / 5 average`}
                            >
                              <div
                                className="h-full rounded-full bg-amber-500/85 transition-[width] dark:bg-amber-400/80"
                                style={{ width: `${starPct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-0.5 sm:text-right">
                          <span className="text-sm font-semibold tabular-nums text-foreground">
                            {r.avgStars.toFixed(1)} <span className="text-amber-600 dark:text-amber-400">★</span>
                          </span>
                          <span className="text-xs tabular-nums text-muted-foreground">
                            {r.count.toLocaleString()} review{r.count === 1 ? '' : 's'}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </SectionCard>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard
              title="Bookings by service"
              description="Top eight booked services"
            >
              {data.services.bookingsByService.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No per-service booking rows.</p>
              ) : (
                <div className="h-[280px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.services.bookingsByService.slice(0, 8).map((row) => ({
                        name: row.service.length > 22 ? `${row.service.slice(0, 22)}…` : row.service,
                        fullName: row.service,
                        count: row.count,
                      }))}
                      layout="vertical"
                      margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                      <YAxis type="category" dataKey="name" width={128} tick={{ fontSize: 10 }} />
                      <Tooltip
                        formatter={(v: number) => [`${v} bookings`, 'Count']}
                        labelFormatter={(_, payload) =>
                          payload?.[0]?.payload?.fullName != null
                            ? String(payload[0].payload.fullName)
                            : 'Service'
                        }
                        cursor={{ fill: 'hsl(var(--muted) / 0.35)' }}
                      />
                      <Bar dataKey="count" fill="#f59e0b" radius={[0, 6, 6, 0]} maxBarSize={26} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SectionCard>
            <SectionCard
              title="Revenue by provider"
              description="Service revenue by provider"
              contentClassName={data.services.revenueByProvider.length === 0 ? undefined : 'p-0'}
            >
              {data.services.revenueByProvider.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No provider revenue in this window.</p>
              ) : (
                <div className="overflow-x-auto [scrollbar-width:thin]">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border/80 hover:bg-transparent">
                        <TableHead className="bg-muted/20 pl-5 font-mono text-xs">Provider</TableHead>
                        <TableHead className="hidden bg-muted/20 md:table-cell">Mix</TableHead>
                        <TableHead className="bg-muted/20 text-right tabular-nums">Payments</TableHead>
                        <TableHead className="bg-muted/20 pr-5 text-right tabular-nums">Revenue</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.services.revenueByProvider.slice(0, 12).map((p) => {
                        const mixPct =
                          servicesAggregates.maxProviderRevenue > 0
                            ? Math.round((p.revenue / servicesAggregates.maxProviderRevenue) * 100)
                            : 0;
                        return (
                          <TableRow key={p.providerId} className="border-border/50 transition-colors hover:bg-muted/25">
                            <TableCell className="max-w-[14rem] pl-5">
                              <span className="break-all font-mono text-xs text-foreground">{p.providerId}</span>
                            </TableCell>
                            <TableCell className="hidden w-[min(32%,14rem)] md:table-cell">
                              <div
                                className="h-2 overflow-hidden rounded-full bg-muted"
                                title={`${mixPct}% of top provider in table`}
                              >
                                <div
                                  className="h-full rounded-full bg-fuchsia-500/80 transition-[width] dark:bg-fuchsia-400/75"
                                  style={{ width: `${Math.max(8, mixPct)}%` }}
                                />
                              </div>
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-muted-foreground">
                              {p.payments.toLocaleString()}
                            </TableCell>
                            <TableCell className="pr-5 text-right text-sm font-semibold tabular-nums text-foreground">
                              {formatUgx(p.revenue)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </SectionCard>
          </div>

          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className={analyticsStatTileClass}>
                <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
                  <XCircle className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="text-[11px] font-semibold uppercase tracking-wider">Cancelled</span>
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                  {data.services.cancellations.total.toLocaleString()}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {data.services.cancellations.withReason.toLocaleString()} with reason ·{' '}
                  {data.services.cancellations.unspecified.toLocaleString()} unspecified
                </p>
              </div>
              <div className={analyticsStatTileClass}>
                <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400">
                  <Search className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="text-[11px] font-semibold uppercase tracking-wider">While searching</span>
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                  {data.services.cancellations.searching.toLocaleString()}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Before provider match</p>
              </div>
              <div className={analyticsStatTileClass}>
                <div className="flex items-center gap-2 text-orange-800 dark:text-orange-300">
                  <Timer className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="text-[11px] font-semibold uppercase tracking-wider">After match</span>
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                  {data.services.cancellations.enRoute.toLocaleString()}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">After match, pre-arrival</p>
              </div>
              <div className={analyticsStatTileClass}>
                <div
                  className={cn(
                    'flex items-center gap-2',
                    data.services.cancellations.safetyCount > 0
                      ? 'text-rose-700 dark:text-rose-400'
                      : 'text-sky-800 dark:text-sky-300',
                  )}
                >
                  <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="text-[11px] font-semibold uppercase tracking-wider">Safety flags</span>
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                  {data.services.cancellations.safetyCount.toLocaleString()}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {data.services.cancellations.safetyCount > 0 ? 'Review safety-related cancels' : 'None this window'}
                </p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <SectionCard
                title="Reasons buyers cancelled"
                description="Cancel reasons breakdown"
              >
                {data.services.cancellations.byReason.filter((r) => r.count > 0).length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">
                    No cancellations in this window.
                  </p>
                ) : (
                  <div className="h-[300px] w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={data.services.cancellations.byReason
                          .filter((r) => r.count > 0)
                          .slice(0, 10)
                          .map((row) => ({
                            name: row.label.length > 22 ? `${row.label.slice(0, 22)}…` : row.label,
                            fullName: row.label,
                            count: row.count,
                          }))}
                        layout="vertical"
                        margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                        <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 10 }} />
                        <Tooltip
                          formatter={(v: number) => [`${v} cancellations`, 'Count']}
                          labelFormatter={(_, payload) =>
                            payload?.[0]?.payload?.fullName != null
                              ? String(payload[0].payload.fullName)
                              : 'Reason'
                          }
                          cursor={{ fill: 'hsl(var(--muted) / 0.35)' }}
                        />
                        <Bar dataKey="count" fill="#e11d48" radius={[0, 6, 6, 0]} maxBarSize={26} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </SectionCard>
              <SectionCard
                title="Stage mix"
                description="Searching vs after match"
              >
                {data.services.cancellations.total === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">No stage mix to chart.</p>
                ) : (
                  <div className="h-[300px] w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                        <Pie
                          data={[
                            { name: 'While searching', value: data.services.cancellations.searching },
                            { name: 'After match', value: data.services.cancellations.enRoute },
                          ].filter((d) => d.value > 0)}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="46%"
                          innerRadius={44}
                          outerRadius={88}
                          paddingAngle={2}
                          label={({ percent }) => `${((percent ?? 0) * 100).toFixed(0)}%`}
                          labelLine={false}
                        >
                          <Cell fill="#f59e0b" stroke="hsl(var(--card))" strokeWidth={2} />
                          <Cell fill="#ea580c" stroke="hsl(var(--card))" strokeWidth={2} />
                        </Pie>
                        <Tooltip formatter={(v: number) => [`${v} cancellations`, 'Count']} />
                        <Legend
                          verticalAlign="bottom"
                          height={36}
                          formatter={(value) => <span className="text-xs text-foreground">{value}</span>}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </SectionCard>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <SectionCard
                title="Reason detail"
                description="Reasons by cancel stage"
                contentClassName={data.services.cancellations.byReason.length === 0 ? undefined : 'p-0'}
              >
                {data.services.cancellations.byReason.filter((r) => r.count > 0).length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">No reason rows yet.</p>
                ) : (
                  <div className="overflow-x-auto [scrollbar-width:thin]">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-b border-border/80 hover:bg-transparent">
                          <TableHead className="bg-muted/20 pl-5">Reason</TableHead>
                          <TableHead className="bg-muted/20 text-right tabular-nums">Searching</TableHead>
                          <TableHead className="bg-muted/20 text-right tabular-nums">After match</TableHead>
                          <TableHead className="bg-muted/20 pr-5 text-right tabular-nums">Share</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.services.cancellations.byReason
                          .filter((r) => r.count > 0)
                          .map((r) => (
                            <TableRow key={r.id} className="border-border/50 transition-colors hover:bg-muted/25">
                              <TableCell className="pl-5">
                                <p className="font-medium text-foreground">{r.label}</p>
                                <p className="text-xs tabular-nums text-muted-foreground">
                                  {r.count.toLocaleString()} total
                                </p>
                              </TableCell>
                              <TableCell className="text-right tabular-nums text-muted-foreground">
                                {r.searching.toLocaleString()}
                              </TableCell>
                              <TableCell className="text-right tabular-nums text-muted-foreground">
                                {r.enRoute.toLocaleString()}
                              </TableCell>
                              <TableCell className="pr-5 text-right text-sm font-semibold tabular-nums text-foreground">
                                {(r.sharePct * 100).toFixed(1)}%
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </SectionCard>
              <SectionCard
                title="Who cancelled"
                description="Who initiated cancel"
              >
                {data.services.cancellations.byActor.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">No actor data for this window.</p>
                ) : (
                  <ul className="space-y-3">
                    {data.services.cancellations.byActor.map((row) => {
                      const pct =
                        data.services.cancellations.total > 0
                          ? Math.round((row.count / data.services.cancellations.total) * 100)
                          : 0;
                      return (
                        <li key={row.actor} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-3 text-sm">
                            <span className="font-medium text-foreground">{row.label}</span>
                            <span className="tabular-nums text-muted-foreground">
                              {row.count.toLocaleString()} · {pct}%
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-rose-500/80"
                              style={{ width: `${Math.max(6, pct)}%` }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </SectionCard>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <SectionCard
                title="Cancellation rate by category"
                description="Cancel rate by category"
                contentClassName={data.services.cancellations.byCategory.length === 0 ? undefined : 'p-0'}
              >
                {data.services.cancellations.byCategory.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">No category cancellations.</p>
                ) : (
                  <div className="overflow-x-auto [scrollbar-width:thin]">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-b border-border/80 hover:bg-transparent">
                          <TableHead className="bg-muted/20 pl-5">Category</TableHead>
                          <TableHead className="bg-muted/20 text-right tabular-nums">Cancelled</TableHead>
                          <TableHead className="bg-muted/20 pr-5 text-right tabular-nums">Rate</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.services.cancellations.byCategory.map((row) => (
                          <TableRow key={row.category} className="border-border/50 hover:bg-muted/25">
                            <TableCell className="pl-5 font-medium">{row.category}</TableCell>
                            <TableCell className="text-right tabular-nums text-muted-foreground">
                              {row.cancelled.toLocaleString()} / {row.total.toLocaleString()}
                            </TableCell>
                            <TableCell className="pr-5 text-right text-sm font-semibold tabular-nums">
                              {(row.rate * 100).toFixed(1)}%
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </SectionCard>
              <SectionCard
                title="Highest-cancel services"
                description="Most-cancelled services"
                contentClassName={data.services.cancellations.byService.length === 0 ? undefined : 'p-0'}
              >
                {data.services.cancellations.byService.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">No per-service cancellation rows.</p>
                ) : (
                  <div className="overflow-x-auto [scrollbar-width:thin]">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-b border-border/80 hover:bg-transparent">
                          <TableHead className="bg-muted/20 pl-5">Service</TableHead>
                          <TableHead className="bg-muted/20 text-right tabular-nums">Cancelled</TableHead>
                          <TableHead className="bg-muted/20 pr-5 text-right tabular-nums">Rate</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.services.cancellations.byService.map((row) => (
                          <TableRow key={row.service} className="border-border/50 hover:bg-muted/25">
                            <TableCell className="max-w-[16rem] pl-5">
                              <span className="line-clamp-2 font-medium">{row.service}</span>
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-muted-foreground">
                              {row.cancelled.toLocaleString()} / {row.total.toLocaleString()}
                            </TableCell>
                            <TableCell className="pr-5 text-right text-sm font-semibold tabular-nums">
                              {(row.rate * 100).toFixed(1)}%
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </SectionCard>
            </div>

            <SectionCard
              title="“Something else” notes"
              description="Other cancel notes"
              contentClassName={data.services.cancellations.recentNotes.length === 0 ? undefined : 'p-0'}
            >
              {data.services.cancellations.recentNotes.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  No free-text cancel notes in this window.
                </p>
              ) : (
                <ul className="divide-y divide-border/60">
                  {data.services.cancellations.recentNotes.map((note, i) => (
                    <li key={`${note.cancelledAt}-${i}`} className="px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">{note.service}</span>
                        <span>· {note.category}</span>
                        <span>
                          · {note.stage === 'en_route' ? 'After match' : 'Searching'} ·{' '}
                          {formatDistanceToNow(parseISO(note.cancelledAt), { addSuffix: true })}
                        </span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-foreground">{note.note}</p>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
        </TabsContent>

        <TabsContent value="customers" className="space-y-8 focus-visible:outline-none">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className={analyticsStatTileClass}>
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <UserPlus className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">New (period)</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {data.customers.newInPeriod.toLocaleString()}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">First-time buyers</p>
            </div>
            <div className={analyticsStatTileClass}>
              <div className="flex items-center gap-2 text-violet-800 dark:text-violet-300">
                <Users className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Returning (period)</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {data.customers.returningInPeriod.toLocaleString()}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Repeat purchasers</p>
            </div>
            <div className={analyticsStatTileClass}>
              <div className="flex items-center gap-2 text-sky-800 dark:text-sky-300">
                <TrendingUp className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Avg. CLV (catalog)</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {formatUgx(data.customers.avgClv)}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Median {formatUgx(data.customers.medianClv)}
              </p>
            </div>
            <div className={analyticsStatTileClass}>
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400">
                <BarChart3 className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Median CLV</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {formatUgx(data.customers.medianClv)}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {customersAggregates.clvSkewHint ?? '50th percentile CLV'}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
              <div
                className={cn('flex h-9 w-9 shrink-0 items-center justify-center', analyticsIconWellMutedClass)}
                aria-hidden
              >
                <Megaphone className="h-4 w-4" />
              </div>
              <p className="min-w-0 text-sm leading-relaxed text-muted-foreground">{data.customers.cacNote}</p>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-muted/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div
                className={cn('flex h-10 w-10 shrink-0 items-center justify-center', analyticsIconWellMutedClass)}
                aria-hidden
              >
                <RotateCcw className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Retention & churn (approx.)</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  Retention: share of active buyers who also purchased before. Churn proxy: new buyers as a share of
                  active — directional only.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 sm:justify-end">
              <div className="text-right">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Retention</p>
                <p
                  className={cn(
                    'text-xl font-bold tabular-nums',
                    data.customers.retentionRateApprox != null && data.customers.retentionRateApprox >= 40
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-foreground',
                  )}
                >
                  {data.customers.retentionRateApprox != null
                    ? `${data.customers.retentionRateApprox.toFixed(1)}%`
                    : '—'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Churn proxy</p>
                <p className="text-xl font-bold tabular-nums text-foreground">
                  {data.customers.churnRateApprox != null ? `${data.customers.churnRateApprox.toFixed(1)}%` : '—'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard
              title="Simplified funnel"
              description="Funnel counts by stage"
            >
              {data.customers.funnel.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No funnel stages in this window.</p>
              ) : (
                <div className="h-[280px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.customers.funnel}
                      layout="vertical"
                      margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                      <YAxis
                        type="category"
                        dataKey="stage"
                        width={168}
                        tick={{ fontSize: 11 }}
                        tickFormatter={(v: string) => (v.length > 22 ? `${v.slice(0, 22)}…` : v)}
                      />
                      <Tooltip
                        formatter={(v: number) => [`${v.toLocaleString()}`, 'Count']}
                        cursor={{ fill: 'hsl(var(--muted) / 0.35)' }}
                      />
                      <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={28}>
                        {data.customers.funnel.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SectionCard>

            <SectionCard
              title="Funnel stages"
              description="Stage conversion detail"
              contentClassName={data.customers.funnel.length === 0 ? undefined : 'p-0'}
            >
              {data.customers.funnel.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No rows.</p>
              ) : (
                <div className="max-h-[min(24rem,58vh)] overflow-auto overscroll-contain [scrollbar-width:thin]">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border/80 hover:bg-transparent">
                        <TableHead className="sticky top-0 z-10 bg-muted/95 pl-5 backdrop-blur-sm">Stage</TableHead>
                        <TableHead className="sticky top-0 z-10 hidden bg-muted/95 backdrop-blur-sm md:table-cell">
                          Mix
                        </TableHead>
                        <TableHead className="sticky top-0 z-10 text-right tabular-nums backdrop-blur-sm">
                          % prior
                        </TableHead>
                        <TableHead className="sticky top-0 z-10 pr-5 text-right tabular-nums backdrop-blur-sm">
                          Count
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.customers.funnel.map((row) => {
                        const mixPct =
                          customersAggregates.funnelMaxCount > 0
                            ? Math.round((row.count / customersAggregates.funnelMaxCount) * 100)
                            : 0;
                        return (
                          <TableRow key={row.stage} className="border-border/50 transition-colors hover:bg-muted/25">
                            <TableCell className="max-w-[14rem] pl-5 font-medium">
                              <span className="line-clamp-2">{row.stage}</span>
                            </TableCell>
                            <TableCell className="hidden w-[min(32%,14rem)] md:table-cell">
                              <div
                                className="h-2 overflow-hidden rounded-full bg-muted"
                                title={`${mixPct}% of largest stage in table`}
                              >
                                <div
                                  className="h-full rounded-full bg-cyan-500/80 transition-[width] dark:bg-cyan-400/75"
                                  style={{ width: `${Math.max(8, mixPct)}%` }}
                                />
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              {row.pctOfPrior != null ? (
                                <Badge variant="secondary" className="tabular-nums">
                                  {row.pctOfPrior.toFixed(1)}%
                                </Badge>
                              ) : (
                                <span className="text-xs text-muted-foreground">—</span>
                              )}
                            </TableCell>
                            <TableCell className="pr-5 text-right text-sm font-semibold tabular-nums text-foreground">
                              {row.count.toLocaleString()}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </SectionCard>
          </div>
        </TabsContent>

        <TabsContent value="vendors" className="space-y-8 focus-visible:outline-none">
          <VendorAnalyticsSection
            leaderboard={data.vendors.leaderboard}
            avgRating={data.vendors.avgRating}
            churnRiskCount={data.vendors.churnRiskCount}
          />
        </TabsContent>

        <TabsContent value="orders" className="space-y-8 focus-visible:outline-none">
          <OrdersAnalyticsSection
            orders={data.orders}
            productOrdersCount={data.overview.productOrdersCount}
            servicePaymentsCount={data.overview.servicePaymentsCount}
          />
        </TabsContent>

        <TabsContent value="marketing" className="space-y-8 focus-visible:outline-none">
          <MarketingAnalyticsSection marketing={data.marketing} />
        </TabsContent>

        <TabsContent value="finance" className="space-y-8 focus-visible:outline-none">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className={analyticsStatTileClass}>
              <div className="flex items-center gap-2 text-indigo-800 dark:text-indigo-300">
                <Layers2 className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Fees (disbursements)</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {formatUgx(data.finance.platformFeesFromDisbursements)}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Disbursement fees in range</p>
            </div>
            <div className={analyticsStatTileClass}>
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400">
                <Timer className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Payouts pending</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {formatUgx(data.finance.payoutsPending)}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Awaiting settlement · Paid (lifetime) {formatUgx(data.finance.payoutsPaid)}
              </p>
            </div>
            <div className={analyticsStatTileClass}>
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Payouts paid</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {formatUgx(data.finance.payoutsPaid)}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Lifetime paid out</p>
            </div>
            <div className={analyticsStatTileClass}>
              <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Outstanding (estimate)</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {formatUgx(data.finance.outstandingVendorBalanceEstimate)}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Estimated vendor balance owed</p>
            </div>
          </div>

          <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
              <div
                className={cn('flex h-9 w-9 shrink-0 items-center justify-center', analyticsIconWellMutedClass)}
                aria-hidden
              >
                <Percent className="h-4 w-4" />
              </div>
              <p className="min-w-0 text-sm leading-relaxed text-muted-foreground">{data.finance.taxNote}</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard
              title="Margin by category"
              description="Revenue and margin by category"
            >
              {data.finance.marginByCategory.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No category margin rows for this window.</p>
              ) : (
                <div className="h-[300px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={data.finance.marginByCategory} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" vertical={false} />
                      <XAxis
                        dataKey="category"
                        tick={{ fontSize: 10 }}
                        tickFormatter={(v: string) => (v.length > 12 ? `${v.slice(0, 12)}…` : v)}
                        interval={0}
                      />
                      <YAxis
                        yAxisId="left"
                        tick={{ fontSize: 11 }}
                        tickFormatter={(v) => (typeof v === 'number' && v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : `${v}`)}
                      />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        tick={{ fontSize: 11 }}
                        tickFormatter={(v) => `${v}%`}
                        domain={[0, 'auto']}
                      />
                      <Tooltip
                        cursor={{ fill: 'hsl(var(--muted) / 0.35)' }}
                        formatter={(value: number, name: string) => {
                          if (name === 'Revenue') return [formatUgx(Number(value)), name];
                          if (name === 'Margin %') return [`${Number(value).toFixed(1)}%`, name];
                          return [value, name];
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar
                        yAxisId="left"
                        dataKey="revenue"
                        name="Revenue"
                        fill="#6366f1"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={52}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="marginPct"
                        name="Margin %"
                        stroke="#10b981"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#10b981', strokeWidth: 2, stroke: 'hsl(var(--card))' }}
                        activeDot={{ r: 6 }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              )}
              {financeAggregates.marginRevenueSum > 0 ? (
                <p className="mt-3 text-center text-[11px] text-muted-foreground">
                  Roll-up revenue in chart · {formatUgx(financeAggregates.marginRevenueSum)} across{' '}
                  {data.finance.marginByCategory.length} line{data.finance.marginByCategory.length === 1 ? '' : 's'}
                </p>
              ) : null}
            </SectionCard>

            <SectionCard
              title="Category margin detail"
              description="Category margin table"
              contentClassName={data.finance.marginByCategory.length === 0 ? undefined : 'p-0'}
            >
              {data.finance.marginByCategory.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No rows to show.</p>
              ) : (
                <div className="max-h-[min(24rem,58vh)] overflow-auto overscroll-contain [scrollbar-width:thin]">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border/80 hover:bg-transparent">
                        <TableHead className="sticky top-0 z-10 bg-muted/95 pl-5 backdrop-blur-sm">Category</TableHead>
                        <TableHead className="sticky top-0 z-10 hidden bg-muted/95 backdrop-blur-sm md:table-cell">
                          Mix
                        </TableHead>
                        <TableHead className="sticky top-0 z-10 bg-muted/95 text-right tabular-nums backdrop-blur-sm">
                          Margin
                        </TableHead>
                        <TableHead className="sticky top-0 z-10 bg-muted/95 pr-5 text-right tabular-nums backdrop-blur-sm">
                          Revenue
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.finance.marginByCategory.map((row) => {
                        const mixPct =
                          financeAggregates.maxCategoryRevenue > 0
                            ? Math.round((row.revenue / financeAggregates.maxCategoryRevenue) * 100)
                            : 0;
                        return (
                          <TableRow key={row.category} className="border-border/50 transition-colors hover:bg-muted/25">
                            <TableCell className="max-w-[12rem] pl-5 font-medium">
                              <span className="line-clamp-2">{row.category}</span>
                            </TableCell>
                            <TableCell className="hidden w-[min(32%,14rem)] md:table-cell">
                              <div
                                className="h-2 overflow-hidden rounded-full bg-muted"
                                title={`${mixPct}% of top category in table`}
                              >
                                <div
                                  className="h-full rounded-full bg-indigo-500/80 transition-[width] dark:bg-indigo-400/75"
                                  style={{ width: `${Math.max(8, mixPct)}%` }}
                                />
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              <Badge variant="secondary" className="tabular-nums">
                                {row.marginPct.toFixed(1)}%
                              </Badge>
                            </TableCell>
                            <TableCell className="pr-5 text-right text-sm font-semibold tabular-nums text-foreground">
                              {formatUgx(row.revenue)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </SectionCard>
          </div>
        </TabsContent>

        <TabsContent value="operations" className="space-y-8 focus-visible:outline-none">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className={analyticsStatTileClass}>
              <div
                className={cn(
                  'flex items-center gap-2',
                  data.operations.supportTicketsOpen > 0 &&
                    data.operations.supportTicketsResolved > 0 &&
                    data.operations.supportTicketsOpen > data.operations.supportTicketsResolved
                    ? 'text-amber-800 dark:text-amber-400'
                    : 'text-slate-800 dark:text-slate-300',
                )}
              >
                <Bell className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Tickets open</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {data.operations.supportTicketsOpen.toLocaleString()}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Open in support queue</p>
            </div>
            <div className={analyticsStatTileClass}>
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Tickets resolved</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {data.operations.supportTicketsResolved.toLocaleString()}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Closed in period</p>
            </div>
            <div className={analyticsStatTileClass}>
              <div className="flex items-center gap-2 text-violet-800 dark:text-violet-300">
                <Timer className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Avg. resolution</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {data.operations.avgResolutionHours != null
                  ? `${data.operations.avgResolutionHours.toFixed(1)} h`
                  : '—'}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Resolved tickets</p>
            </div>
            <div className={analyticsStatTileClass}>
              <div className="flex items-center gap-2 text-slate-800 dark:text-slate-300">
                <XCircle className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Failed transactions</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {data.operations.failedTransactions.toLocaleString()}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {operationsAggregates.txTotal > 0 && operationsAggregates.txFailurePct != null
                  ? `${operationsAggregates.txFailurePct.toFixed(1)}% of ${operationsAggregates.txTotal.toLocaleString()}`
                  : 'No tracked attempts'}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div
                  className={cn('flex h-10 w-10 shrink-0 items-center justify-center', analyticsIconWellMutedClass)}
                  aria-hidden
                >
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Payment attempts (tracked)</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    Succeeded vs. failed counts follow payment collections when rows exist in range; otherwise in-memory payment
                    stats. Row count reflects payment payloads loaded for this filter.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-6 sm:justify-end">
                <div className="text-right">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Succeeded</p>
                  <p className="text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {data.operations.succeededTransactions.toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Failed</p>
                  <p
                    className={cn(
                      'text-xl font-bold tabular-nums',
                      data.operations.failedTransactions > 0
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-foreground',
                    )}
                  >
                    {data.operations.failedTransactions.toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Payment rows</p>
                  <p className="text-xl font-bold tabular-nums text-foreground">
                    {data.paytotaRowCount.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard
              title="Common ticket subjects"
              description="Top ticket subjects"
            >
              {data.operations.commonTicketSubjects.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No ticket subjects in this window.</p>
              ) : (
                <div className="h-[280px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.operations.commonTicketSubjects.map((row) => ({
                        label: row.subject.length > 24 ? `${row.subject.slice(0, 24)}…` : row.subject,
                        fullSubject: row.subject,
                        count: row.count,
                      }))}
                      layout="vertical"
                      margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                      <YAxis type="category" dataKey="label" width={132} tick={{ fontSize: 10 }} />
                      <Tooltip
                        formatter={(v: number) => [`${v.toLocaleString()}`, 'Tickets']}
                        labelFormatter={(_, payload) =>
                          payload?.[0]?.payload?.fullSubject != null
                            ? String(payload[0].payload.fullSubject)
                            : 'Subject'
                        }
                        cursor={{ fill: 'hsl(var(--muted) / 0.35)' }}
                      />
                      <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={26}>
                        {data.operations.commonTicketSubjects.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SectionCard>

            <SectionCard
              title="Subject breakdown"
              description="Subject count detail"
              contentClassName={data.operations.commonTicketSubjects.length === 0 ? undefined : 'p-0'}
            >
              {data.operations.commonTicketSubjects.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No rows.</p>
              ) : (
                <div className="max-h-[min(24rem,58vh)] overflow-auto overscroll-contain [scrollbar-width:thin]">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border/80 hover:bg-transparent">
                        <TableHead className="sticky top-0 z-10 bg-muted/95 pl-5 backdrop-blur-sm">Subject</TableHead>
                        <TableHead className="sticky top-0 z-10 hidden bg-muted/95 backdrop-blur-sm md:table-cell">
                          Mix
                        </TableHead>
                        <TableHead className="sticky top-0 z-10 pr-5 text-right tabular-nums backdrop-blur-sm">
                          Count
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.operations.commonTicketSubjects.map((row) => {
                        const mixPct =
                          operationsAggregates.maxSubjectCount > 0
                            ? Math.round((row.count / operationsAggregates.maxSubjectCount) * 100)
                            : 0;
                        return (
                          <TableRow key={row.subject} className="border-border/50 transition-colors hover:bg-muted/25">
                            <TableCell className="max-w-[min(100%,18rem)] pl-5">
                              <span className="line-clamp-3 text-sm font-medium text-foreground">{row.subject}</span>
                            </TableCell>
                            <TableCell className="hidden w-[min(32%,14rem)] md:table-cell">
                              <div
                                className="h-2 overflow-hidden rounded-full bg-muted"
                                title={`${mixPct}% of top subject in table`}
                              >
                                <div
                                  className="h-full rounded-full bg-slate-500/80 transition-[width] dark:bg-slate-400/75"
                                  style={{ width: `${Math.max(8, mixPct)}%` }}
                                />
                              </div>
                            </TableCell>
                            <TableCell className="pr-5 text-right text-sm font-semibold tabular-nums text-foreground">
                              {row.count.toLocaleString()}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </SectionCard>
          </div>
        </TabsContent>

        <TabsContent value="predictive" className="space-y-8 focus-visible:outline-none">
          <div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-muted/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div
                className={cn('flex h-10 w-10 shrink-0 items-center justify-center', analyticsIconWellMutedClass)}
                aria-hidden
              >
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Demand trend</p>
                <p className="mt-1 text-sm leading-relaxed text-foreground/90">{data.predictive.demandTrendLabel}</p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className={cn(analyticsStatTileClass, "sm:col-span-2 lg:col-span-1")}>
              <div className="flex items-center gap-2 text-violet-800 dark:text-violet-300">
                <LineChartIcon className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">30-day revenue forecast</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {formatUgx(data.predictive.revenueForecastNext30d)}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Extrapolated from recent months</p>
            </div>
            <div className={analyticsStatTileClass}>
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <Package className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Restock signals</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {insightsAggregates.restockCount.toLocaleString()}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Velocity heuristic flags</p>
            </div>
            <div className={analyticsStatTileClass}>
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400">
                <Percent className="h-4 w-4 shrink-0" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Pricing hints</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {insightsAggregates.priceHintCount.toLocaleString()}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Pricing guardrail rows</p>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center justify-end gap-2">
            <Button type="button" variant="outline" size="sm" className="gap-2" asChild>
              <Link href="/admin/products">
                <Package className="h-3.5 w-3.5" />
                Manage catalog
              </Link>
            </Button>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard
              title="Restock suggestions"
              description="Fast-mover restock hints"
              contentClassName={data.predictive.restockSuggestions.length === 0 ? undefined : 'p-0'}
            >
              {data.predictive.restockSuggestions.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  No restock suggestions for this filter set.
                </p>
              ) : (
                <ul className="max-h-[min(28rem,60vh)] divide-y divide-border/60 overflow-y-auto overscroll-contain text-sm [scrollbar-width:thin]">
                  {data.predictive.restockSuggestions.map((s) => (
                    <li key={s.productId} className="flex gap-3 px-5 py-4 first:pt-4 last:pb-4">
                      <div
                        className={cn('flex h-9 w-9 shrink-0 items-center justify-center', analyticsIconWellMutedClass)}
                        aria-hidden
                      >
                        <Package className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold leading-snug text-foreground">{s.name}</p>
                        <p className="mt-1.5 text-xs font-mono text-muted-foreground">{s.productId}</p>
                        <p className="mt-2 leading-relaxed text-muted-foreground">{s.reason}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
            <SectionCard
              title="Price optimization hints"
              description="Discount and compare-at hints"
              contentClassName={data.predictive.priceOptimizationHints.length === 0 ? undefined : 'p-0'}
            >
              {data.predictive.priceOptimizationHints.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  No pricing hints for this filter set.
                </p>
              ) : (
                <ul className="max-h-[min(28rem,60vh)] divide-y divide-border/60 overflow-y-auto overscroll-contain text-sm [scrollbar-width:thin]">
                  {data.predictive.priceOptimizationHints.map((s) => (
                    <li key={s.productId} className="flex gap-3 px-5 py-4 first:pt-4 last:pb-4">
                      <div
                        className={cn('flex h-9 w-9 shrink-0 items-center justify-center', analyticsIconWellMutedClass)}
                        aria-hidden
                      >
                        <Tag className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold leading-snug text-foreground">{s.name}</p>
                        <p className="mt-1.5 text-xs font-mono text-muted-foreground">{s.productId}</p>
                        <p className="mt-2 leading-relaxed text-muted-foreground">{s.hint}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>

          <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
              <div
                className={cn('flex h-9 w-9 shrink-0 items-center justify-center', analyticsIconWellMutedClass)}
                aria-hidden
              >
                <Layers2 className="h-4 w-4" />
              </div>
              <p className="min-w-0 text-sm leading-relaxed text-muted-foreground">
                Personalized recommendations for buyers already run on the storefront feed; this admin tab stays focused
                on aggregate demand, inventory nudges, and pricing guardrails for the selected date range and scopes.
              </p>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="reports" className="space-y-6 focus-visible:outline-none">
          <p className="text-sm text-muted-foreground">
            CSV and print exports use the active scope filters (dates, vendor, categories).
          </p>

          <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">
            <div className={analyticsBriefingCardClass}>
              <div
                className="hidden"
                aria-hidden
              />
              <div className="relative flex flex-col gap-4">
                <div className="flex items-start gap-3">
                  <div
                    className={cn('flex h-11 w-11 shrink-0 items-center justify-center', analyticsIconWellPrimaryClass)}
                    aria-hidden
                  >
                    <Download className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <h2 className="text-base font-semibold tracking-tight text-foreground">Full briefing pack</h2>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      UTF-8 CSV for spreadsheets, plus a print/PDF briefing that covers the entire platform
                      dataset for this window.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-border/70 bg-muted/30 px-3 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Active scope
                  </p>
                  <ul className="mt-2 space-y-2 text-sm text-foreground/95">
                    <li className="grid gap-0.5 sm:grid-cols-[5rem_1fr] sm:gap-x-3">
                      <span className="text-muted-foreground">Range</span>
                      <span className="font-medium leading-snug">{reportsScopeSummary.rangeLine}</span>
                    </li>
                    <li className="grid gap-0.5 sm:grid-cols-[5rem_1fr] sm:gap-x-3">
                      <span className="text-muted-foreground">Vendor</span>
                      <span className="min-w-0 font-medium leading-snug">{reportsScopeSummary.vendorLabel}</span>
                    </li>
                    <li className="grid gap-0.5 sm:grid-cols-[5rem_1fr] sm:gap-x-3">
                      <span className="text-muted-foreground">Categories</span>
                      <span className="min-w-0 font-medium leading-snug">
                        {reportsScopeSummary.productCatLabel}
                        <span className="text-muted-foreground"> · </span>
                        {reportsScopeSummary.serviceCatLabel}
                      </span>
                    </li>
                  </ul>
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Included sections
                  </p>
                  <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                    {[
                      'Overview KPIs, MoM/YoY, conversion',
                      'Sales mix, vendors, products, services, payments, regions',
                      'Inventory velocity, idle listings, shelf pricing',
                      'Service bookings, ratings, cancellations & reasons',
                      'Customers, funnel, CLV, retention',
                      'Vendor leaderboard & fulfillment',
                      'Orders, status mix, payment success',
                      'Marketing campaigns & proxy views',
                      'Finance, payouts, category margins',
                      'Operations, tickets, failed transactions',
                      'Predictive insights, alerts, weekday heatmap',
                      'Catalog appendix and data assumptions',
                    ].map((line) => (
                      <li
                        key={line}
                        className="flex gap-2 rounded-2xl border border-border/70 bg-muted/30 px-2.5 py-2 text-xs leading-relaxed text-foreground/90 dark:bg-muted/15"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-border/50 pt-4">
                  <Button
                    type="button"
                    className="gap-2"
                    onClick={() => downloadAnalyticsCsv(data)}
                  >
                    <Download className="h-4 w-4" />
                    Download CSV
                  </Button>
                  <Button type="button" variant="outline" className="gap-2 border-border/80" onClick={() => window.print()}>
                    <Printer className="h-4 w-4" />
                    Print / save PDF
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex flex-col rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)] p-5">
              <div className="flex items-start gap-3">
                <div
                  className={cn('flex h-11 w-11 shrink-0 items-center justify-center', analyticsIconWellPrimaryClass)}
                  aria-hidden
                >
                  <CalendarClock className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold tracking-tight text-foreground">Scheduled delivery</h2>
                    <Badge
                      variant="secondary"
                      className="border border-violet-500/25 bg-violet-500/10 text-xs font-medium text-violet-950 dark:text-violet-100"
                    >
                      Coming soon
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    Automated digests will reuse the same query parameters as manual exports once email or webhook
                    delivery is connected.
                  </p>
                </div>
              </div>

              <ul className="mt-4 flex-1 space-y-3">
                <li className="flex gap-3 rounded-2xl border border-border/70 bg-card px-3 py-3 shadow-[var(--admin-shadow-sm)]">
                  <div
                    className={cn('flex h-9 w-9 shrink-0 items-center justify-center', analyticsIconWellMutedClass)}
                    aria-hidden
                  >
                    <Mail className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">Weekly email digest</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      Roll-up of revenue, orders, and alerts for leadership inboxes.
                    </p>
                  </div>
                </li>
                <li className="flex gap-3 rounded-2xl border border-border/70 bg-card px-3 py-3 shadow-[var(--admin-shadow-sm)]">
                  <div
                    className={cn('flex h-9 w-9 shrink-0 items-center justify-center', analyticsIconWellMutedClass)}
                    aria-hidden
                  >
                    <BarChart3 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">Monthly snapshot</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      Longer window CSV pushed on a schedule or fetched from a signed cron URL.
                    </p>
                  </div>
                </li>
              </ul>

              <div className="mt-4 rounded-2xl border border-dashed border-border/80 bg-muted/30 px-3 py-2.5">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  <span className="font-medium text-foreground/90">Integration note:</span> wire a mail provider or
                  queue worker to call{' '}
                  <code className="rounded bg-muted px-1 py-0.5 font-mono text-[10px] text-foreground/90">
                    /api/admin/analytics
                  </code>{' '}
                  with the same filters you set above.
                </p>
              </div>

              <Button type="button" variant="secondary" disabled className="mt-4 w-full gap-2 sm:w-auto" size="sm">
                <CalendarClock className="h-4 w-4 opacity-50" />
                Schedule report
              </Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="visuals" className="space-y-6 focus-visible:outline-none">
          <div className="flex flex-col gap-4">
            {!compareMode ? (
              <div className="rounded-2xl border border-dashed border-border/80 bg-muted/30 px-6 py-10 text-center">
                <div
                  className={cn('mx-auto flex h-12 w-12 items-center justify-center', analyticsIconWellLavenderClass)}
                  aria-hidden
                >
                  <LineChartIcon className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-base font-semibold tracking-tight text-foreground">Comparison chart hidden</h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                  Enable <span className="font-medium text-foreground">Comparison charts in Visuals</span> in the
                  filters card above to show current category revenue next to a baseline derived from MoM %.
                </p>
                <Button type="button" className="mt-5 gap-2" onClick={() => setCompareMode(true)}>
                  <LineChartIcon className="h-4 w-4" />
                  Turn on comparison
                </Button>
              </div>
            ) : categoryCompareData.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border/80 bg-muted/30 px-6 py-12 text-center">
                <BarChart3 className="mx-auto h-9 w-9 text-muted-foreground/70" aria-hidden />
                <p className="mt-3 text-sm font-medium text-foreground">No categories to compare</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  This window has no category revenue. Widen the date range or clear category filters.
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)]">
                <div className="border-b border-border px-5 py-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold tracking-tight text-[var(--admin-navy)]">
                        Category revenue — current vs. baseline
                      </h3>
                      <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                        Side-by-side bars; baseline approximates the prior period using platform MoM %.
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-medium text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#3b82f6]" aria-hidden />
                        Current
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#94a3b8]" aria-hidden />
                        Baseline
                      </span>
                    </div>
                  </div>
                </div>
                <div className="p-4 sm:p-5">
                  <div className="h-[min(22rem,55vh)] w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={categoryCompareData}
                        margin={{ top: 8, right: 8, left: 4, bottom: 8 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" vertical={false} />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 10 }}
                          tickLine={false}
                          axisLine={{ className: 'stroke-border' }}
                        />
                        <YAxis
                          tick={{ fontSize: 11 }}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(v) =>
                            typeof v === 'number' && v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : `${v}`
                          }
                        />
                        <Tooltip
                          formatter={(v: number) => formatUgx(v)}
                          cursor={{ fill: 'hsl(var(--muted) / 0.35)' }}
                        />
                        <Legend wrapperStyle={{ paddingTop: 8 }} />
                        <Bar dataKey="current" fill="#3b82f6" name="Current" radius={[6, 6, 0, 0]} maxBarSize={48} />
                        <Bar dataKey="previous" fill="#94a3b8" name="Baseline" radius={[6, 6, 0, 0]} maxBarSize={48} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="mt-4 border-t border-border/50 pt-4 text-xs leading-relaxed text-muted-foreground">
                    Baseline bars are modeled from MoM % — for an exact prior-category breakdown, export twice with
                    shifted date ranges in the Reports tab.
                  </p>
                </div>
              </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--admin-shadow-sm)]">
              <div className="border-b border-border px-5 py-3.5">
                <h3 className="text-sm font-semibold tracking-tight text-[var(--admin-navy)]">Weekday activity</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  P orders · S bookings by weekday
                </p>
              </div>
              <div className="space-y-4 p-4 sm:p-5">
                <div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-muted/30 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span
                      className="h-2 w-20 shrink-0 rounded-full bg-muted-foreground/40"
                      aria-hidden
                    />
                    <span>Lower → higher combined activity</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    <span className="font-medium text-foreground/90">Legend:</span> P orders · S bookings
                  </p>
                </div>

                <div className="grid grid-cols-7 gap-1.5 sm:gap-3">
                  {data.heatmapWeekday.map((h) => {
                    const total = h.productOrders + h.serviceBookings;
                    const intensity = total / heatMax;
                    const isPeak = heatmapPeakDay?.weekday === h.weekday && total > 0;
                    return (
                      <div key={h.weekday} className="flex min-w-0 flex-col items-center gap-2 text-center">
                        <div
                          title={`${h.weekday}: ${h.productOrders} product orders, ${h.serviceBookings} service bookings`}
                          className={cn(
                            'flex h-16 w-full max-w-[6rem] flex-col justify-end rounded-xl border p-2 text-[10px] font-medium transition-transform sm:h-[5.25rem]',
                            isPeak && 'ring-2 ring-primary/50 ring-offset-2 ring-offset-background sm:scale-[1.02]',
                            intensity < 0.15
                              ? 'border-border/70 bg-muted text-muted-foreground'
                              : intensity < 0.4
                                ? 'border-primary/25 bg-primary/20 text-[oklch(0.32_0.06_162)]'
                                : intensity < 0.7
                                  ? 'border-primary/35 bg-primary/45 text-primary-foreground'
                                  : 'border-primary/50 bg-primary text-primary-foreground',
                          )}
                        >
                          <span className="text-[11px] font-semibold tracking-tight">{h.weekday}</span>
                          <span className="mt-1">
                            P{h.productOrders} · S{h.serviceBookings}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {heatmapPeakDay && heatmapPeakDay.productOrders + heatmapPeakDay.serviceBookings > 0 ? (
                  <p className="flex flex-wrap items-center gap-2 rounded-2xl border border-border/70 bg-muted/30 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                    <TrendingUp className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
                    <span>
                      <span className="font-medium text-foreground">Busiest day:</span> {heatmapPeakDay.weekday} (
                      {heatmapPeakDay.productOrders} orders · {heatmapPeakDay.serviceBookings} bookings)
                    </span>
                  </p>
                ) : (
                  <p className="rounded-2xl border border-border/70 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                    No product or service activity in this window for the heatmap.
                  </p>
                )}
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="alerts" className="space-y-6 focus-visible:outline-none">
          {sortedAlerts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/80 bg-muted/30 px-6 py-14 text-center">
              <div
                  className={cn('mx-auto flex h-12 w-12 items-center justify-center', analyticsIconWellMintClass)}
                  aria-hidden
                >
                  <CheckCircle2 className="h-7 w-7" />
              </div>
              <h2 className="mt-5 text-base font-semibold tracking-tight text-foreground">All clear</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                No rules fired for this date range and scope. Adjust filters or check back after more activity.
              </p>
            </div>
          ) : (
            <ul className="space-y-3" aria-label="Analytics alerts">
              {sortedAlerts.map((a, i) => {
                const severityLabel =
                  a.severity === 'critical' ? 'Critical' : a.severity === 'warning' ? 'Warning' : 'Info';
                const Icon = a.severity === 'info' ? Info : AlertTriangle;
                return (
                  <li
                    key={`${a.title}-${i}`}
                    className={cn(
                      analyticsSoftCardHoverClass,
                      'relative overflow-hidden text-sm hover:bg-muted/15',
                      'before:absolute before:top-0 before:bottom-0 before:left-0 before:w-[3px]',
                      a.severity === 'critical' && 'before:bg-rose-500',
                      a.severity === 'warning' && 'before:bg-amber-500',
                      a.severity === 'info' && 'before:bg-sky-500',
                    )}
                  >
                    <div className="flex gap-4 p-4 pl-5">
                      <span
                        className={cn(
                          'flex h-11 w-11 shrink-0 items-center justify-center',
                          a.severity === 'info' ? analyticsIconWellLavenderClass : analyticsIconWellCoralClass,
                        )}
                        aria-hidden
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2 gap-y-1">
                          <p className="font-semibold tracking-tight text-foreground">{a.title}</p>
                          <Badge
                            variant="outline"
                            className={cn(
                              'text-[10px] font-semibold uppercase tracking-wide',
                              a.severity === 'critical' &&
                                'border-rose-500/40 bg-rose-500/10 text-rose-900 dark:text-rose-100',
                              a.severity === 'warning' &&
                                'border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-100',
                              a.severity === 'info' &&
                                'border-sky-500/35 bg-sky-500/8 text-sky-900 dark:text-sky-100',
                            )}
                          >
                            {severityLabel}
                          </Badge>
                        </div>
                        <p className="text-sm leading-relaxed text-muted-foreground">{a.detail}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
              <div
                className={cn('flex h-9 w-9 shrink-0 items-center justify-center', analyticsIconWellMutedClass)}
                aria-hidden
              >
                <Megaphone className="h-4 w-4" />
              </div>
              <p className="min-w-0 text-xs leading-relaxed text-muted-foreground">
                <span className="font-medium text-foreground/90">Notifications:</span> these alerts are dashboard-only
                until you connect email, Slack, or webhooks. Reuse the same thresholds in a worker that polls{' '}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-[10px] text-foreground/90">
                  /api/admin/analytics
                </code>
                .
              </p>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <AdminAnalyticsPrintReport data={data} />

      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 12mm 12mm 14mm;
          }
          html,
          body {
            height: auto !important;
            overflow: visible !important;
            background: #fff !important;
            color: #111 !important;
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          .no-print {
            display: none !important;
          }
          #admin-analytics-root {
            max-width: none !important;
            padding: 0 !important;
            margin: 0 !important;
            background: #fff !important;
          }
          main[data-page-scroll] {
            overflow: visible !important;
            height: auto !important;
            max-height: none !important;
            padding-top: 0 !important;
          }
          .flex.h-screen {
            display: block !important;
            height: auto !important;
            overflow: visible !important;
            background: #fff !important;
          }
          .admin-analytics-print {
            display: block !important;
            color: #111;
            font-size: 10.5px;
            line-height: 1.4;
          }
          .admin-analytics-print h1 {
            margin: 0 0 6px;
            font-size: 22px;
            letter-spacing: -0.03em;
          }
          .admin-analytics-print h2 {
            margin: 0 0 8px;
            padding-bottom: 4px;
            border-bottom: 1.5px solid #111;
            font-size: 13px;
            letter-spacing: 0.04em;
            text-transform: uppercase;
            break-after: avoid;
          }
          .admin-analytics-print h3 {
            margin: 10px 0 4px;
            font-size: 11px;
            break-after: avoid;
          }
          .print-cover {
            margin-bottom: 16px;
          }
          .print-brand {
            margin: 0 0 4px;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.18em;
            text-transform: uppercase;
            color: #0f6b4d;
          }
          .print-lede {
            margin: 0 0 12px;
            max-width: 42rem;
            color: #444;
          }
          .print-meta {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 4px 16px;
            margin: 0;
          }
          .print-meta dt {
            font-size: 9px;
            text-transform: uppercase;
            letter-spacing: 0.12em;
            color: #666;
          }
          .print-meta dd {
            margin: 0 0 4px;
            font-weight: 600;
          }
          .print-section {
            margin: 0 0 14px;
          }
          .print-section > h2,
          .print-block h3,
          .print-kpis {
            break-inside: avoid;
            break-after: avoid;
          }
          .print-kpis {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 6px 10px;
            margin: 0 0 8px;
          }
          .print-kpis dt {
            font-size: 8.5px;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            color: #666;
          }
          .print-kpis dd {
            margin: 0;
            font-weight: 650;
            font-variant-numeric: tabular-nums;
          }
          .print-block {
            margin: 8px 0;
            break-inside: auto;
          }
          .print-block table {
            width: 100%;
            border-collapse: collapse;
          }
          .print-block th,
          .print-block td {
            border-bottom: 0.5px solid #d6d6d6;
            padding: 3px 5px;
            text-align: left;
            vertical-align: top;
          }
          .print-block th {
            font-size: 8.5px;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: #555;
          }
          .print-empty,
          .print-note {
            margin: 0 0 8px;
            color: #555;
          }
          .print-notes {
            margin: 0;
            padding-left: 16px;
          }
          .print-footer {
            margin-top: 18px;
            padding-top: 8px;
            border-top: 0.5px solid #ccc;
            font-size: 9px;
            color: #666;
          }
        }
      `}</style>
    </div>
  );
}
