'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Vendor } from '@/lib/db';
import { ArrowLeft, DollarSign, Package, ShoppingBag, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  AdminEmpty,
  AdminError,
  AdminKpi,
  AdminKpiGrid,
  AdminPageHeader,
  AdminPageSkeleton,
  AdminSection,
  adminStatusMeta,
} from '@/components/admin/ui';

interface VendorAnalytics {
  totalRevenue: number;
  totalOrders: number;
  totalProducts: number;
  averageOrderValue: number;
  ordersByStatus: Record<string, number>;
}

function formatUgx(n: number) {
  return `UGX ${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

export default function VendorAnalyticsPage() {
  const params = useParams<{ id: string }>();
  const rawId = params?.id;
  const id = Array.isArray(rawId) ? rawId[0] : rawId;

  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [analytics, setAnalytics] = useState<VendorAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      if (!id || !String(id).trim()) {
        setLoading(false);
        setError('Missing vendor id.');
        return;
      }

      try {
        setError(null);
        const res = await fetch(`/api/admin/vendors/${encodeURIComponent(String(id))}/analytics`, {
          cache: 'no-store',
        });

        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
          vendor?: Vendor;
          analytics?: VendorAnalytics;
        };

        if (!res.ok) {
          throw new Error(body.error || `Request failed (${res.status})`);
        }

        if (!body.vendor || !body.analytics) {
          throw new Error('Invalid response from server');
        }

        setVendor(body.vendor);
        setAnalytics(body.analytics);
      } catch (e) {
        console.error('Failed to fetch vendor analytics:', e);
        setError(e instanceof Error ? e.message : 'Could not load vendor analytics.');
        setVendor(null);
        setAnalytics(null);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [id]);

  const statusTotal = useMemo(() => {
    if (!analytics) return 0;
    return Object.values(analytics.ordersByStatus).reduce((a, b) => a + b, 0);
  }, [analytics]);

  if (loading) {
    return <AdminPageSkeleton />;
  }

  if (error) {
    return (
      <div className="space-y-6">
        <AdminError
          title="Couldn't load vendor analytics"
          description={error}
          action={
            <Button variant="outline" size="sm" asChild>
              <Link href={id ? `/admin/vendors/${id}` : '/admin/vendors'}>Back to vendor</Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (!analytics) {
    return (
      <AdminEmpty
        title="No analytics available"
        description="No analytics data for this vendor."
      />
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={`${vendor?.name ?? 'Vendor'} — Analytics`}
        description="Performance snapshot: revenue, orders, catalog size, and status mix."
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link href={`/admin/vendors/${id}`}>
              <ArrowLeft className="h-3.5 w-3.5" />
              Overview
            </Link>
          </Button>
        }
      />

      <AdminKpiGrid>
        <AdminKpi
          label="Total revenue"
          value={formatUgx(analytics.totalRevenue)}
          sub="Attributed product revenue"
          icon={DollarSign}
        />
        <AdminKpi
          label="Orders"
          value={analytics.totalOrders.toLocaleString()}
          sub="Recorded product orders"
          icon={ShoppingBag}
        />
        <AdminKpi
          label="Products"
          value={analytics.totalProducts.toLocaleString()}
          sub="Listings on record"
          icon={Package}
        />
        <AdminKpi
          label="Avg. order value"
          value={formatUgx(analytics.averageOrderValue)}
          sub="Mean revenue per order"
          icon={TrendingUp}
        />
      </AdminKpiGrid>

      <AdminSection
        title="Orders by status"
        description="Share of orders in each state — useful for fulfillment and support."
      >
        {statusTotal === 0 ? (
          <p className="text-sm text-muted-foreground">No order status data for this vendor.</p>
        ) : (
          <ul className="space-y-5">
            {Object.entries(analytics.ordersByStatus)
              .sort(([, a], [, b]) => b - a)
              .map(([status, value]) => {
                const pct = statusTotal > 0 ? Math.round((value / statusTotal) * 1000) / 10 : 0;
                const label = adminStatusMeta('order', status).label;
                return (
                  <li key={status} className="space-y-2">
                    <div className="flex items-baseline justify-between gap-4 text-sm">
                      <span className="font-medium text-foreground">{label}</span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">
                        <span className="font-semibold text-foreground">{value}</span>
                        <span className="ml-2 text-xs">({pct}%)</span>
                      </span>
                    </div>
                    <Progress value={pct} className="h-1.5 bg-muted" />
                  </li>
                );
              })}
          </ul>
        )}
      </AdminSection>
    </div>
  );
}