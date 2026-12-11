'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { format } from 'date-fns';
import type { Product, Vendor } from '@/lib/db';
import { formatProductPriceLabel } from '@/lib/product-variants';
import { ProductFormDialog } from '@/components/admin/product-form';
import {
  adminFetchJson,
  invalidateAdminQuery,
  peekAdminQuery,
  setAdminQuery,
} from '@/lib/admin/admin-query-cache';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AnalyticsSectionCard } from '@/components/admin/admin-analytics-ui';
import {
  AdminEmpty,
  AdminError,
  AdminKpi,
  AdminKpiGrid,
  AdminPage,
  AdminPageHeader,
  AdminPageSkeleton,
  AdminToolbar,
} from '@/components/admin/ui';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit,
  Eye,
  EyeOff,
  LayoutGrid,
  MoreHorizontal,
  Package,
  Plus,
  RefreshCw,
  Search,
  Inbox,
  Star,
  Store,
  Table2,
  Trash2,
} from 'lucide-react';

const PAGE_SIZE = 24;

type CatalogFilter = 'all' | 'live' | 'draft' | 'featured' | 'requested';
type ViewMode = 'table' | 'gallery';
type SortKey = 'newest' | 'name' | 'price-asc' | 'price-desc';

function productInstant(value: Date | string | undefined): number {
  if (!value) return 0;
  const t = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isFinite(t) ? t : 0;
}

function formatUpdated(value: Date | string | undefined): string {
  const t = productInstant(value);
  if (!t) return '—';
  return format(new Date(t), 'd MMM yyyy');
}

function productImageSrc(product: Product): string {
  const src = (product.image || product.images?.[0] || '').trim();
  return src.length > 0 ? src : '/products/default.jpg';
}

function matchesQuery(product: Product, vendorName: string, q: string): boolean {
  if (!q) return true;
  const hay = [
    product.name,
    product.sku,
    product.brand,
    product.category,
    product.subcategory,
    product.slug,
    vendorName,
  ]
    .join(' ')
    .toLowerCase();
  return hay.includes(q);
}

function StatusBadges({ product }: { product: Product }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {product.published ? (
        <Badge variant="outline" className="border-emerald-200 bg-emerald-50 font-medium text-emerald-800">
          Live
        </Badge>
      ) : (
        <Badge variant="outline" className="font-medium text-muted-foreground">
          Draft
        </Badge>
      )}
      {product.featured ? (
        <Badge variant="outline" className="font-medium">
          Featured
        </Badge>
      ) : product.featuredRequestPending ? (
        <Badge variant="outline" className="font-medium text-muted-foreground">
          Feature requested
        </Badge>
      ) : null}
    </div>
  );
}

const PRODUCTS_CACHE_KEY = '/api/products';
const VENDORS_CACHE_KEY = '/api/vendors';

type CatalogCache = { products: Product[]; vendors: Vendor[] };

export default function ProductsPage() {
  const initialCached = useRef(peekAdminQuery<CatalogCache>('admin:catalog'));
  const [products, setProducts] = useState<Product[]>(initialCached.current?.products ?? []);
  const [vendors, setVendors] = useState<Vendor[]>(initialCached.current?.vendors ?? []);
  const [loading, setLoading] = useState(!initialCached.current);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [filter, setFilter] = useState<CatalogFilter>('all');
  const [category, setCategory] = useState('all');
  const [vendorId, setVendorId] = useState('all');
  const [sort, setSort] = useState<SortKey>('newest');
  const [view, setView] = useState<ViewMode>('table');
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [mutatingIds, setMutatingIds] = useState<Set<string>>(() => new Set());
  const initialLoadDone = useRef(Boolean(initialCached.current));

  const vendorNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const vendor of vendors) {
      map.set(vendor.id, vendor.name);
    }
    return map;
  }, [vendors]);

  const vendorLabel = useCallback(
    (id: string) => vendorNameById.get(id) || 'Unassigned vendor',
    [vendorNameById],
  );

  const fetchCatalog = useCallback(async (opts?: { silent?: boolean; force?: boolean }) => {
    setError(null);
    if (!opts?.silent && !initialLoadDone.current) {
      setLoading(true);
    } else if (!opts?.silent) {
      setRefreshing(true);
    }

    try {
      const force = opts?.force === true;
      const [productData, vendorData] = await Promise.all([
        adminFetchJson<unknown>(PRODUCTS_CACHE_KEY, { force }),
        adminFetchJson<unknown>(VENDORS_CACHE_KEY, { force }).catch(() => []),
      ]);
      const nextProducts = Array.isArray(productData) ? (productData as Product[]) : [];
      const nextVendors = Array.isArray(vendorData) ? (vendorData as Vendor[]) : [];
      setProducts(nextProducts);
      setVendors(nextVendors);
      setAdminQuery('admin:catalog', { products: nextProducts, vendors: nextVendors });
    } catch (err) {
      console.error('Failed to fetch catalog:', err);
      setError('Could not load the catalog. Try refreshing.');
      if (!initialCached.current) setProducts([]);
    } finally {
      initialLoadDone.current = true;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchCatalog();
  }, [fetchCatalog]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(query.trim().toLowerCase()), 280);
    return () => window.clearTimeout(t);
  }, [query]);

  useEffect(() => {
    setPage(1);
  }, [filter, debouncedQuery, category, vendorId, sort]);

  const stats = useMemo(() => {
    const total = products.length;
    const live = products.filter((p) => p.published).length;
    const draft = total - live;
    const featured = products.filter((p) => p.featured).length;
    const requested = products.filter((p) => p.featuredRequestPending && !p.featured).length;
    return {
      total,
      live,
      draft,
      featured,
      requested,
      liveRate: total > 0 ? (live / total) * 100 : 0,
    };
  }, [products]);

  const categories = useMemo(() => {
    const names = new Set<string>();
    for (const product of products) {
      const name = product.category?.trim();
      if (name) names.add(name);
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [products]);

  const catalogVendors = useMemo(() => {
    const used = new Set(products.map((p) => p.vendorId).filter(Boolean));
    return vendors
      .filter((v) => used.has(v.id))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [products, vendors]);

  const filtered = useMemo(() => {
    const next = products.filter((product) => {
      if (filter === 'live' && !product.published) return false;
      if (filter === 'draft' && product.published) return false;
      if (filter === 'featured' && !product.featured) return false;
      if (filter === 'requested' && !(product.featuredRequestPending && !product.featured)) return false;
      if (category !== 'all' && product.category !== category) return false;
      if (vendorId !== 'all' && product.vendorId !== vendorId) return false;
      return matchesQuery(product, vendorLabel(product.vendorId), debouncedQuery);
    });

    next.sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name);
      if (sort === 'price-asc') return a.price - b.price;
      if (sort === 'price-desc') return b.price - a.price;
      return productInstant(b.updatedAt ?? b.createdAt) - productInstant(a.updatedAt ?? a.createdAt);
    });
    return next;
  }, [products, filter, category, vendorId, debouncedQuery, sort, vendorLabel]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE) || 1);
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const rangeFrom = filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const rangeTo = Math.min(safePage * PAGE_SIZE, filtered.length);

  const openCreate = () => {
    setEditingProduct(null);
    setDialogOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditingProduct(product);
    setDialogOpen(true);
  };

  const patchProduct = async (product: Product, updates: Partial<Product>, success: string) => {
    setMutatingIds((current) => {
      const next = new Set(current);
      next.add(product.id);
      return next;
    });
    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || 'Could not update listing');
      }
      const updated = (await response.json()) as Product;
      setProducts((current) => current.map((item) => (item.id === product.id ? { ...item, ...updated } : item)));
      toast.success(success);
    } catch (err) {
      console.error('Failed to update product:', err);
      toast.error(err instanceof Error ? err.message : 'Could not update listing');
    } finally {
      setMutatingIds((current) => {
        const next = new Set(current);
        next.delete(product.id);
        return next;
      });
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/products/${pendingDelete.id}`, { method: 'DELETE' });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || 'Failed to delete product');
      }
      invalidateAdminQuery(PRODUCTS_CACHE_KEY);
      invalidateAdminQuery('admin:catalog');
      setProducts((current) => current.filter((item) => item.id !== pendingDelete.id));
      toast.success('Listing removed');
      setPendingDelete(null);
    } catch (err) {
      console.error('Failed to delete product:', err);
      toast.error(err instanceof Error ? err.message : 'Could not delete this listing');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <AdminPageSkeleton />;

  return (
    <AdminPage>
      <AdminPageHeader
        title="Products"
        description="Live listings only."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={refreshing}
              onClick={() => void fetchCatalog({ force: true })}
            >
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
              Refresh
            </Button>
            <Button type="button" size="sm" className="gap-2" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add product
            </Button>
          </>
        }
      />

      {error ? <AdminError title="Catalog unavailable" description={error} /> : null}

      <AdminKpiGrid cols={5}>
        <AdminKpi
          label="Catalog"
          value={stats.total.toLocaleString()}
          sub="All SKUs"
          icon={Package}
          active={filter === 'all'}
          onClick={() => setFilter('all')}
        />
        <AdminKpi
          label="Live"
          value={stats.live.toLocaleString()}
          sub={
            stats.draft
              ? `${stats.draft.toLocaleString()} hidden · ${Math.round(stats.liveRate)}% published`
              : 'Every listing is published'
          }
          icon={Eye}
          active={filter === 'live'}
          onClick={() => setFilter('live')}
        />
        <AdminKpi
          label="Drafts"
          value={stats.draft.toLocaleString()}
          sub="Hidden"
          icon={EyeOff}
          active={filter === 'draft'}
          onClick={() => setFilter('draft')}
        />
        <AdminKpi
          label="Featured"
          value={stats.featured.toLocaleString()}
          sub="Featured"
          icon={Star}
          active={filter === 'featured'}
          onClick={() => setFilter('featured')}
        />
        <AdminKpi
          label="Requests"
          value={stats.requested.toLocaleString()}
          sub="Pending feature"
          icon={Inbox}
          active={filter === 'requested'}
          onClick={() => setFilter('requested')}
        />
      </AdminKpiGrid>

      <AnalyticsSectionCard
        title="Listings"
        description="Search and manage catalog."
        contentClassName="p-0"
      >
          <div className="border-b border-border px-4 py-4 sm:px-5">
            <AdminToolbar>
              <div className="relative min-w-0 flex-1 md:max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search name, SKU, brand, vendor…"
                  className="h-9 pl-9"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="h-9 w-[11.5rem]">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All categories</SelectItem>
                    {categories.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={vendorId} onValueChange={setVendorId}>
                  <SelectTrigger className="h-9 w-[12.5rem]">
                    <SelectValue placeholder="Vendor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All vendors</SelectItem>
                    {catalogVendors.map((vendor) => (
                      <SelectItem key={vendor.id} value={vendor.id}>
                        {vendor.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={sort} onValueChange={(value) => setSort(value as SortKey)}>
                  <SelectTrigger className="h-9 w-[10.5rem]">
                    <SelectValue placeholder="Sort" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Recently updated</SelectItem>
                    <SelectItem value="name">Name A–Z</SelectItem>
                    <SelectItem value="price-asc">Price low–high</SelectItem>
                    <SelectItem value="price-desc">Price high–low</SelectItem>
                  </SelectContent>
                </Select>
                <div className="inline-flex rounded-2xl border border-border/70 bg-muted/40 p-1">
                  <Button
                    type="button"
                    size="sm"
                    variant={view === 'table' ? 'secondary' : 'ghost'}
                    className="h-8 rounded-md px-3"
                    onClick={() => setView('table')}
                    aria-pressed={view === 'table'}
                  >
                    <Table2 className="h-4 w-4" />
                    <span className="sr-only sm:not-sr-only sm:ml-1.5">Table</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={view === 'gallery' ? 'secondary' : 'ghost'}
                    className="h-8 rounded-md px-3"
                    onClick={() => setView('gallery')}
                    aria-pressed={view === 'gallery'}
                  >
                    <LayoutGrid className="h-4 w-4" />
                    <span className="sr-only sm:not-sr-only sm:ml-1.5">Gallery</span>
                  </Button>
                </div>
              </div>
            </AdminToolbar>
          </div>

          {filtered.length === 0 ? (
            <AdminEmpty
              title="No listings match"
              description="Try different filters or add a product."
              icon={Package}
              action={
                <Button type="button" size="sm" onClick={openCreate}>
                  <Plus className="h-4 w-4" />
                  Add product
                </Button>
              }
              className="py-20"
            />
          ) : view === 'gallery' ? (
            <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {pageItems.map((product) => {
                const busy = mutatingIds.has(product.id);
                return (
                  <article
                    key={product.id}
                    className="group flex flex-col overflow-hidden rounded-lg border border-border bg-background transition hover:bg-muted/20"
                  >
                    <button
                      type="button"
                      className="relative aspect-[4/3] overflow-hidden bg-muted"
                      onClick={() => openEdit(product)}
                    >
                      <Image
                        src={productImageSrc(product)}
                        alt=""
                        fill
                        sizes="(max-width: 640px) 100vw, 25vw"
                        className="object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                    </button>
                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <div className="space-y-1">
                        <h2 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">
                          {product.name}
                        </h2>
                        <p className="truncate text-xs text-muted-foreground">
                          {vendorLabel(product.vendorId)}
                          {product.sku ? ` · ${product.sku}` : ''}
                        </p>
                      </div>
                      <StatusBadges product={product} />
                      <p className="text-sm font-semibold tabular-nums text-foreground">
                        {formatProductPriceLabel(product)}
                      </p>
                      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                        <label className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Switch
                            checked={product.published}
                            disabled={busy}
                            onCheckedChange={(checked) =>
                              void patchProduct(
                                product,
                                { published: checked },
                                checked ? 'Listing is live' : 'Listing unpublished',
                              )
                            }
                          />
                          Storefront
                        </label>
                        <ProductActions
                          product={product}
                          busy={busy}
                          onEdit={() => openEdit(product)}
                          onApproveFeature={() =>
                            void patchProduct(product, { featured: true }, 'Featured on homepage')
                          }
                          onUnfeature={() => void patchProduct(product, { featured: false }, 'Removed from featured')}
                          onDelete={() => setPendingDelete(product)}
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-[18rem]">Product</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Storefront</TableHead>
                  <TableHead className="text-right">Updated</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageItems.map((product) => {
                  const busy = mutatingIds.has(product.id);
                  return (
                    <TableRow key={product.id} className="group">
                      <TableCell>
                        <button
                          type="button"
                          className="flex min-w-0 items-center gap-3 text-left"
                          onClick={() => openEdit(product)}
                        >
                          <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                            <Image
                              src={productImageSrc(product)}
                              alt=""
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-foreground">{product.name}</span>
                            <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                              {product.sku || 'No SKU'}
                              {product.brand ? ` · ${product.brand}` : ''}
                            </span>
                          </span>
                        </button>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm">
                          <Store className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <span className="truncate">{vendorLabel(product.vendorId)}</span>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[10rem] truncate text-sm text-muted-foreground">
                        {product.category || '—'}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm font-medium tabular-nums">
                        {formatProductPriceLabel(product)}
                      </TableCell>
                      <TableCell>
                        <StatusBadges product={product} />
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={product.published}
                          disabled={busy}
                          onCheckedChange={(checked) =>
                            void patchProduct(
                              product,
                              { published: checked },
                              checked ? 'Listing is live' : 'Listing unpublished',
                            )
                          }
                          aria-label={product.published ? 'Unpublish listing' : 'Publish listing'}
                        />
                      </TableCell>
                      <TableCell className="text-right text-xs tabular-nums text-muted-foreground">
                        {formatUpdated(product.updatedAt ?? product.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <ProductActions
                          product={product}
                          busy={busy}
                          onEdit={() => openEdit(product)}
                          onApproveFeature={() =>
                            void patchProduct(product, { featured: true }, 'Featured on homepage')
                          }
                          onUnfeature={() => void patchProduct(product, { featured: false }, 'Removed from featured')}
                          onDelete={() => setPendingDelete(product)}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}

          {filtered.length > 0 ? (
            <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-xs text-muted-foreground sm:text-sm">
                Showing {rangeFrom.toLocaleString()}–{rangeTo.toLocaleString()} of {filtered.length.toLocaleString()}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-lg"
                  disabled={safePage <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <span className="min-w-[4.5rem] text-center text-xs tabular-nums text-muted-foreground">
                  {safePage} / {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-lg"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : null}
      </AnalyticsSectionCard>

      <ProductFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        product={editingProduct}
        onSuccess={() => {
          invalidateAdminQuery(PRODUCTS_CACHE_KEY);
          invalidateAdminQuery('admin:catalog');
          void fetchCatalog({ silent: true, force: true });
        }}
      />

      <AlertDialog open={Boolean(pendingDelete)} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this listing?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete
                ? `${pendingDelete.name} will be deleted from the catalog. This cannot be undone.`
                : 'This listing will be deleted from the catalog.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Keep listing</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                void confirmDelete();
              }}
            >
              {deleting ? 'Removing…' : 'Delete product'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminPage>
  );
}

function ProductActions({
  product,
  busy,
  onEdit,
  onApproveFeature,
  onUnfeature,
  onDelete,
}: {
  product: Product;
  busy: boolean;
  onEdit: () => void;
  onApproveFeature: () => void;
  onUnfeature: () => void;
  onDelete: () => void;
}) {
  const needsFeatureReview = product.featuredRequestPending && !product.featured;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 rounded-lg" disabled={busy}>
          <MoreHorizontal className="h-4 w-4" />
          <span className="sr-only">Listing actions</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onClick={onEdit}>
          <Edit className="h-4 w-4" />
          Edit listing
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`/products/${product.id}`} target="_blank" rel="noreferrer">
            <ArrowUpRight className="h-4 w-4" />
            View on storefront
          </Link>
        </DropdownMenuItem>
        {needsFeatureReview ? (
          <DropdownMenuItem onClick={onApproveFeature}>
            <Check className="h-4 w-4" />
            Approve feature
          </DropdownMenuItem>
        ) : product.featured ? (
          <DropdownMenuItem onClick={onUnfeature}>
            <Star className="h-4 w-4" />
            Remove featured
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onClick={onApproveFeature}>
            <Star className="h-4 w-4" />
            Feature on homepage
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          <Trash2 className="h-4 w-4" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
