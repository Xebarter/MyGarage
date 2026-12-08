'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { formatProductPriceLabel } from '@/lib/product-variants';
import { formatUgx } from '@/lib/format-ugx';
import { Order, Product, Vendor } from '@/lib/db';
import { ArrowRight, Package, ShoppingBag, Star, Truck } from 'lucide-react';
import {
  AdminEmpty,
  AdminError,
  AdminKpi,
  AdminKpiGrid,
  AdminListSkeleton,
  AdminPageHeader,
  AdminSection,
} from '@/components/admin/ui';
import { Button } from '@/components/ui/button';

interface VendorAnalytics {
  totalRevenue: number;
  totalOrders: number;
  totalProducts: number;
  averageOrderValue: number;
}

export default function VendorOverviewPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [analytics, setAnalytics] = useState<VendorAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setError(null);
        const [vendorRes, productRes, orderRes, analyticsRes] = await Promise.all([
          fetch(`/api/vendors/${id}`),
          fetch(`/api/vendor/products?vendorId=${id}`),
          fetch(`/api/vendor/orders?vendorId=${id}`),
          fetch(`/api/vendor/analytics?vendorId=${id}`),
        ]);

        if (!vendorRes.ok || !productRes.ok || !orderRes.ok || !analyticsRes.ok) {
          throw new Error('Failed to fetch vendor workspace');
        }
        setVendor(await vendorRes.json());
        const productsData = await productRes.json();
        const ordersData = await orderRes.json();
        setProducts(Array.isArray(productsData) ? productsData : []);
        setOrders(Array.isArray(ordersData) ? ordersData : []);
        setAnalytics(await analyticsRes.json());
      } catch (err) {
        console.error('Failed to fetch vendor workspace:', err);
        setError('Could not load vendor workspace data.');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-6">
        <AdminPageHeader title="Overview" description="Loading workspace…" />
        <AdminListSkeleton rows={4} />
      </div>
    );
  }

  if (!vendor) {
    return <AdminPageHeader title="Overview" description="Vendor not found." />;
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={vendor.name}
        description={[vendor.address, `${vendor.email} · ${vendor.phone}`].filter(Boolean).join(' · ')}
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5 py-1 text-sm font-medium tabular-nums">
            <Star className="h-3.5 w-3.5 text-muted-foreground" />
            {vendor.rating.toFixed(1)}
          </span>
        }
      />

      {error ? <AdminError title="Partial load error" description={error} /> : null}

      <AdminKpiGrid>
        <AdminKpi
          label="Products"
          value={String(analytics?.totalProducts ?? products.length)}
          icon={Package}
        />
        <AdminKpi
          label="Orders"
          value={String(analytics?.totalOrders ?? orders.length)}
          icon={ShoppingBag}
        />
        <AdminKpi
          label="Revenue"
          value={formatUgx(analytics?.totalRevenue ?? 0)}
        />
        <AdminKpi
          label="Avg. order value"
          value={formatUgx(analytics?.averageOrderValue ?? 0)}
        />
      </AdminKpiGrid>

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminSection
          title="Recent products"
          action={
            <Button variant="ghost" size="sm" className="h-8 text-xs" asChild>
              <Link href={`/admin/vendors/${id}/products`}>View all</Link>
            </Button>
          }
        >
          {products.length === 0 ? (
            <AdminEmpty title="No products" description="This vendor has no products yet." />
          ) : (
            <ul className="divide-y divide-border">
              {products.slice(0, 5).map((product) => (
                <li
                  key={product.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{product.name}</p>
                    <p className="text-xs text-muted-foreground">{product.sku}</p>
                  </div>
                  <span className="shrink-0 text-sm font-medium tabular-nums">
                    {formatProductPriceLabel(product)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </AdminSection>

        <AdminSection title="Quick actions">
          <ul className="space-y-1">
            <li>
              <Link
                href={`/admin/vendors/${id}/products`}
                className="flex items-center justify-between rounded-md px-3 py-2.5 text-sm transition-colors hover:bg-muted/50"
              >
                Manage products
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </li>
            <li>
              <Link
                href={`/admin/vendors/${id}/orders`}
                className="flex items-center justify-between rounded-md px-3 py-2.5 text-sm transition-colors hover:bg-muted/50"
              >
                Review orders
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </li>
            <li>
              <Link
                href={`/admin/vendors/${id}/analytics`}
                className="flex items-center justify-between rounded-md px-3 py-2.5 text-sm transition-colors hover:bg-muted/50"
              >
                View analytics
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </li>
            <li>
              <Link
                href={`/admin/vendors/${id}/settings`}
                className="flex items-center justify-between rounded-md px-3 py-2.5 text-sm transition-colors hover:bg-muted/50"
              >
                Update profile
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </li>
            <li>
              <Link
                href="/admin/vendors"
                className="flex items-center justify-between rounded-md px-3 py-2.5 text-sm transition-colors hover:bg-muted/50"
              >
                Back to directory
                <Truck className="h-4 w-4 text-muted-foreground" />
              </Link>
            </li>
          </ul>
        </AdminSection>
      </div>
    </div>
  );
}