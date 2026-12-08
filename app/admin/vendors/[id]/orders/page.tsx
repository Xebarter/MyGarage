'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { ShoppingBag } from 'lucide-react';
import { Order, Vendor } from '@/lib/db';
import {
  AdminEmpty,
  AdminError,
  AdminKpi,
  AdminKpiGrid,
  AdminListSkeleton,
  AdminPageHeader,
  AdminSection,
  AdminStatusBadge,
} from '@/components/admin/ui';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const STATUS_KEYS = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'] as const;

function statusTitle(status: string) {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function VendorOrdersPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setError(null);
        const [vendorRes, orderRes] = await Promise.all([
          fetch(`/api/vendors/${id}`),
          fetch(`/api/vendor/orders?vendorId=${id}`),
        ]);

        if (!vendorRes.ok || !orderRes.ok) {
          throw new Error('Failed to fetch vendor orders');
        }
        setVendor(await vendorRes.json());
        const ordersData = await orderRes.json();
        setOrders(Array.isArray(ordersData) ? ordersData : []);
      } catch (err) {
        console.error('Failed to fetch vendor orders:', err);
        setError('Could not load vendor orders.');
        setOrders([]);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [id]);

  const statusCount = useMemo(() => {
    return orders.reduce<Record<string, number>>((acc, order) => {
      acc[order.status] = (acc[order.status] ?? 0) + 1;
      return acc;
    }, {});
  }, [orders]);

  if (loading) {
    return (
      <div className="space-y-6">
        <AdminPageHeader title="Orders" description="Loading…" />
        <AdminListSkeleton rows={8} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={`${vendor?.name ?? 'Vendor'} — Orders`}
        description="Orders containing this vendor's products."
      />

      {error ? <AdminError title="Could not load orders" description={error} /> : null}

      <AdminKpiGrid cols={5}>
        {STATUS_KEYS.map((status) => (
          <AdminKpi
            key={status}
            label={statusTitle(status)}
            value={String(statusCount[status] ?? 0)}
          />
        ))}
      </AdminKpiGrid>

      <AdminSection
        title="Order list"
        description={
          orders.length === 0
            ? 'No orders yet'
            : `${orders.length.toLocaleString()} order${orders.length === 1 ? '' : 's'}`
        }
        flush
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden sm:table-cell">Items</TableHead>
                <TableHead className="hidden md:table-cell">Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5}>
                    <AdminEmpty
                      icon={ShoppingBag}
                      title="No orders found"
                      description="No orders include products from this vendor yet."
                    />
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="text-sm font-medium tabular-nums">
                      #{order.id.slice(0, 8)}
                    </TableCell>
                    <TableCell>
                      <div className="min-w-0 max-w-[200px]">
                        <p className="truncate text-sm font-medium" title={order.customerName}>
                          {order.customerName}
                        </p>
                        <p className="truncate text-xs text-muted-foreground" title={order.customerEmail}>
                          {order.customerEmail}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <AdminStatusBadge domain="order" status={order.status} />
                    </TableCell>
                    <TableCell className="hidden text-sm tabular-nums sm:table-cell">
                      {order.items.length}
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </AdminSection>
    </div>
  );
}