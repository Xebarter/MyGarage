'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Package } from 'lucide-react';
import { Product, Vendor } from '@/lib/db';
import { formatProductPriceLabel } from '@/lib/product-variants';
import {
  AdminEmpty,
  AdminError,
  AdminListSkeleton,
  AdminPageHeader,
  AdminSection,
} from '@/components/admin/ui';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function VendorProductsPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setError(null);
        const [vendorRes, productRes] = await Promise.all([
          fetch(`/api/vendors/${id}`),
          fetch(`/api/vendor/products?vendorId=${id}`),
        ]);
        if (!vendorRes.ok || !productRes.ok) {
          throw new Error('Failed to fetch vendor products');
        }
        setVendor(await vendorRes.json());
        const productData = await productRes.json();
        setProducts(Array.isArray(productData) ? productData : []);
      } catch (err) {
        console.error('Failed to fetch vendor products:', err);
        setError('Could not load vendor products.');
        setProducts([]);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title="Products"
          description="Loading catalog…"
        />
        <AdminListSkeleton rows={8} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={`${vendor?.name ?? 'Vendor'} — Products`}
        description="All products currently assigned to this vendor."
      />

      {error ? (
        <AdminError title="Could not load products" description={error} />
      ) : null}

      <AdminSection
        title="Catalog"
        description={
          products.length === 0
            ? 'No listings yet'
            : `${products.length.toLocaleString()} product${products.length === 1 ? '' : 's'}`
        }
        flush
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[140px]">Name</TableHead>
                <TableHead className="hidden sm:table-cell">SKU</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead className="hidden sm:table-cell">Featured</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5}>
                    <AdminEmpty
                      icon={Package}
                      title="No products yet"
                      description="This vendor does not have products in the catalog."
                    />
                  </TableCell>
                </TableRow>
              ) : (
                products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground" title={product.name}>
                          {product.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground sm:hidden" title={product.sku}>
                          {product.sku}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="hidden max-w-[120px] truncate text-sm text-muted-foreground sm:table-cell" title={product.sku}>
                      {product.sku}
                    </TableCell>
                    <TableCell className="hidden max-w-[120px] truncate text-sm text-muted-foreground md:table-cell" title={product.category}>
                      {product.category}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm font-medium tabular-nums">
                      {formatProductPriceLabel(product)}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {product.featured ? (
                        <Badge variant="secondary" className="text-[11px] font-medium">
                          Featured
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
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