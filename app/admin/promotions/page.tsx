'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Promotion, PromoCarouselItem, Product } from '@/lib/db';
import { Trash2, Edit, Plus, Tag, Megaphone } from 'lucide-react';
import { PromotionForm } from '@/components/admin/promotion-form';
import { uploadPromotionBanner } from '@/lib/upload-promotion-banner';
import {
  AdminEmpty,
  AdminError,
  AdminKpi,
  AdminKpiGrid,
  AdminPage,
  AdminPageHeader,
  AdminPageSkeleton,
  AdminSection,
  AdminStatusBadge,
} from '@/components/admin/ui';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

interface AdApplication {
  id: string;
  vendorId: string;
  scope: 'single' | 'all';
  productId?: string;
  productName?: string;
  message?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export default function PromotionsPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [adApplications, setAdApplications] = useState<AdApplication[]>([]);
  const [promoItems, setPromoItems] = useState<PromoCarouselItem[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingPromotion, setEditingPromotion] = useState<Promotion | null>(null);
  const [showPromoModal, setShowPromoModal] = useState(false);
  const [editingPromoItemId, setEditingPromoItemId] = useState<string | null>(null);
  const [promoSaving, setPromoSaving] = useState(false);
  const [promoFromApplication, setPromoFromApplication] = useState<AdApplication | null>(null);
  const [dragPromoId, setDragPromoId] = useState<string | null>(null);
  const [promoDraft, setPromoDraft] = useState<{
    productId: string;
    bannerUrl: string;
    active: boolean;
    sortOrder: number;
    source: "admin" | "vendor_application";
  }>({ productId: "", bannerUrl: "", active: true, sortOrder: 0, source: "admin" });

  const promoItemsSorted = useMemo(() => {
    return [...promoItems].sort(
      (a, b) =>
        (a.sortOrder ?? 0) - (b.sortOrder ?? 0) ||
        a.updatedAt.getTime() - b.updatedAt.getTime(),
    );
  }, [promoItems]);

  useEffect(() => {
    fetchPromotions();
  }, []);

  async function fetchPromotions() {
    try {
      setError(null);
      const [promotionsRes, adApplicationsRes, promoRes, productsRes] = await Promise.all([
        fetch('/api/promotions'),
        fetch('/api/ad-applications'),
        fetch('/api/promoted-products'),
        fetch('/api/products'),
      ]);
      if (!promotionsRes.ok || !adApplicationsRes.ok || !promoRes.ok || !productsRes.ok) {
        throw new Error('Failed to fetch promotions data');
      }
      const promotionsData = await promotionsRes.json();
      const adApplicationsData = await adApplicationsRes.json();
      const promoData = await promoRes.json();
      const productsData = await productsRes.json();
      setPromotions(Array.isArray(promotionsData) ? promotionsData : []);
      setAdApplications(Array.isArray(adApplicationsData) ? adApplicationsData : []);
      const parsedPromo = Array.isArray(promoData)
        ? (promoData as Array<Partial<PromoCarouselItem>>).map((raw) => {
            const createdAt = raw.createdAt ? new Date(raw.createdAt as any) : new Date(0);
            const updatedAt = raw.updatedAt ? new Date(raw.updatedAt as any) : createdAt;
            const sortOrder = typeof raw.sortOrder === "number" && Number.isFinite(raw.sortOrder) ? raw.sortOrder : 0;
            return {
              id: String(raw.id ?? ""),
              productId: String(raw.productId ?? ""),
              bannerUrl: String(raw.bannerUrl ?? ""),
              sortOrder,
              source: (raw.source as any) ?? "admin",
              adApplicationId: raw.adApplicationId ?? undefined,
              active: Boolean(raw.active ?? true),
              createdAt,
              updatedAt,
            } as PromoCarouselItem;
          })
        : [];
      setPromoItems(parsedPromo.filter((p) => p.id && p.productId && p.bannerUrl));
      setAllProducts(Array.isArray(productsData) ? productsData : []);
    } catch (error) {
      console.error('Failed to fetch promotions:', error);
      setError('Could not load promotions data.');
      setPromotions([]);
      setAdApplications([]);
      setPromoItems([]);
      setAllProducts([]);
    } finally {
      setLoading(false);
    }
  }

  async function deletePromotion(id: string) {
    if (!confirm('Are you sure you want to delete this promotion?')) return;

    try {
      const response = await fetch(`/api/promotions/${id}`, { method: 'DELETE' });
      if (response.ok) {
        setPromotions(promotions.filter(p => p.id !== id));
      }
    } catch (error) {
      console.error('Failed to delete promotion:', error);
      alert('Failed to delete promotion.');
    }
  }

  function handleEdit(promotion: Promotion) {
    setEditingPromotion(promotion);
    setShowForm(true);
  }

  function handleFormClose() {
    setShowForm(false);
    setEditingPromotion(null);
    fetchPromotions();
  }

  async function updateAdApplicationStatus(id: string, status: 'approved' | 'rejected') {
    try {
      // If approved, force the admin to attach a banner + create a promo carousel item
      // so the home page carousel stays consistent (only promoted products show).
      if (status === "approved") {
        const app = adApplications.find((a) => a.id === id) ?? null;
        if (app) {
          let productId: string | null = app.productId ?? null;
          if (!productId && app.scope === "all") {
            const res = await fetch(`/api/vendor/products?vendorId=${encodeURIComponent(app.vendorId)}`);
            const data = await res.json();
            const vendorProducts = Array.isArray(data) ? (data as Product[]) : [];
            if (vendorProducts.length > 0) {
              productId = vendorProducts[Math.floor(Math.random() * vendorProducts.length)]?.id ?? null;
            }
          }
          if (!productId) {
            setError("This application can't be promoted yet: no product found for the vendor.");
            return;
          }
          setPromoFromApplication(app);
          setPromoDraft({
            productId,
            bannerUrl: "",
            active: true,
            sortOrder: promoItems.length,
            source: "vendor_application",
          });
          setShowPromoModal(true);
          return;
        }
      }

      const response = await fetch(`/api/ad-applications/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        throw new Error('Could not update application');
      }

      fetchPromotions();
    } catch (error) {
      console.error('Failed to update ad application:', error);
    }
  }

  async function savePromoCarouselItem() {
    if (!promoDraft.productId || !promoDraft.bannerUrl) return;
    setPromoSaving(true);
    try {
      const isEdit = Boolean(editingPromoItemId);
      const url = isEdit ? `/api/promoted-products/${editingPromoItemId}` : "/api/promoted-products";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: promoDraft.productId,
          bannerUrl: promoDraft.bannerUrl,
          source: promoDraft.source,
          active: promoDraft.active,
          sortOrder: promoDraft.sortOrder,
          adApplicationId: promoFromApplication?.id ?? undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed");

      if (promoFromApplication) {
        await fetch(`/api/ad-applications/${promoFromApplication.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "approved" }),
        });
      }

      setShowPromoModal(false);
      setEditingPromoItemId(null);
      setPromoFromApplication(null);
      setPromoDraft({ productId: "", bannerUrl: "", active: true, sortOrder: 0, source: "admin" });
      await fetchPromotions();
    } catch {
      setError("Failed to save promo carousel item.");
    } finally {
      setPromoSaving(false);
    }
  }

  async function deletePromoItem(id: string) {
    if (!confirm("Remove this promoted banner?")) return;
    try {
      const res = await fetch(`/api/promoted-products/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      setPromoItems((prev) => prev.filter((p) => p.id !== id));
    } catch {
      setError("Failed to delete promoted banner.");
    }
  }

  async function persistPromoOrder(next: PromoCarouselItem[]) {
    setPromoItems(next);
    try {
      await Promise.all(
        next.map((item, idx) =>
          fetch(`/api/promoted-products/${item.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sortOrder: idx }),
          }),
        ),
      );
      // Refresh to get canonical order from server.
      await fetchPromotions();
    } catch {
      setError("Failed to persist promo ordering.");
      await fetchPromotions();
    }
  }

  function closePromoModal() {
    if (promoSaving) return;
    setShowPromoModal(false);
    setEditingPromoItemId(null);
    setPromoFromApplication(null);
    setPromoDraft({ productId: '', bannerUrl: '', active: true, sortOrder: 0, source: 'admin' });
  }

  const pendingApplications = adApplications.filter((a) => a.status === 'pending').length;

  if (loading) {
    return <AdminPageSkeleton />;
  }

  return (
    <AdminPage>
      <AdminPageHeader
        title="Promotions & discounts"
        description="Manage discount codes, home carousel banners, and vendor ad applications."
        actions={
          <Button type="button" size="sm" onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4" />
            Add promotion
          </Button>
        }
      />

      {error ? (
        <AdminError title="Something went wrong" description={error} />
      ) : null}

      <AdminKpiGrid cols={3}>
        <AdminKpi label="Discount codes" value={String(promotions.length)} icon={Tag} />
        <AdminKpi label="Carousel banners" value={String(promoItems.length)} icon={Megaphone} />
        <AdminKpi
          label="Pending applications"
          value={String(pendingApplications)}
          sub={`${adApplications.length} total applications`}
          icon={Megaphone}
        />
      </AdminKpiGrid>

      {showForm ? (
        <PromotionForm promotion={editingPromotion} onClose={handleFormClose} />
      ) : null}

      <Dialog open={showPromoModal} onOpenChange={(open) => !open && closePromoModal()}>
        <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-lg">
          <DialogHeader className="border-b border-border px-5 py-4">
            <DialogTitle>
              {promoFromApplication
                ? 'Create promo banner (vendor application)'
                : editingPromoItemId
                  ? 'Edit promo banner'
                  : 'Add promo banner'}
            </DialogTitle>
          </DialogHeader>

          <div className="min-h-0 space-y-4 overflow-y-auto px-5 py-4">
            <div className="space-y-2">
              <Label htmlFor="promo-product">Product</Label>
              <Select
                value={promoDraft.productId || undefined}
                onValueChange={(value) => setPromoDraft((p) => ({ ...p, productId: value }))}
                disabled={Boolean(promoFromApplication)}
              >
                <SelectTrigger id="promo-product" className="h-9">
                  <SelectValue placeholder="Select a product…" />
                </SelectTrigger>
                <SelectContent>
                  {allProducts.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="promo-banner">Banner image</Label>
              <Input
                id="promo-banner"
                type="file"
                accept="image/*"
                className="h-9 cursor-pointer file:border-0 file:bg-transparent file:text-sm file:font-medium"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setPromoDraft((p) => ({ ...p, bannerUrl: '' }));
                  try {
                    const url = await uploadPromotionBanner(file);
                    setPromoDraft((p) => ({ ...p, bannerUrl: url }));
                  } catch {
                    setError('Banner upload failed.');
                  } finally {
                    e.target.value = '';
                  }
                }}
              />
              {promoDraft.bannerUrl ? (
                <div className="overflow-hidden rounded-lg border border-border bg-muted/30">
                  <img
                    src={promoDraft.bannerUrl}
                    alt="Promo banner preview"
                    className="h-40 w-full object-cover"
                  />
                </div>
              ) : null}
              <p className="text-xs text-muted-foreground">
                This banner image is what shoppers see in the home Promotion carousel (not the product image).
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="promoActive"
                checked={promoDraft.active}
                onCheckedChange={(checked) =>
                  setPromoDraft((p) => ({ ...p, active: checked === true }))
                }
              />
              <Label htmlFor="promoActive" className="font-normal">
                Active
              </Label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="promo-priority">Priority</Label>
              <Input
                id="promo-priority"
                type="number"
                min={0}
                value={promoDraft.sortOrder}
                className="h-9"
                onChange={(e) =>
                  setPromoDraft((p) => ({ ...p, sortOrder: Number(e.target.value) || 0 }))
                }
              />
              <p className="text-xs text-muted-foreground">
                Lower numbers appear first. You can also drag banners in the list to reorder.
              </p>
            </div>
          </div>

          <DialogFooter className="border-t border-border px-5 py-4 sm:justify-end">
            <Button type="button" variant="outline" size="sm" disabled={promoSaving} onClick={closePromoModal}>
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={promoSaving || !promoDraft.productId || !promoDraft.bannerUrl}
              onClick={() => void savePromoCarouselItem()}
            >
              {promoSaving ? 'Saving…' : editingPromoItemId ? 'Save changes' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AdminSection
        title="Promotion carousel"
        description="Only products added here appear on the home page carousel, using the uploaded banner image."
        action={
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setPromoFromApplication(null);
              setEditingPromoItemId(null);
              setPromoDraft({
                productId: '',
                bannerUrl: '',
                active: true,
                sortOrder: promoItems.length,
                source: 'admin',
              });
              setShowPromoModal(true);
            }}
          >
            Add banner
          </Button>
        }
      >
        {promoItems.length === 0 ? (
          <AdminEmpty title="No promoted products yet" description="Add a banner to feature products on the home carousel." />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {promoItemsSorted.map((item) => {
              const product = allProducts.find((p) => p.id === item.productId);
              return (
                <div
                  key={item.id}
                  className={cn(
                    'overflow-hidden rounded-lg border border-border bg-background',
                    dragPromoId === item.id && 'ring-1 ring-primary/40',
                  )}
                  draggable
                  onDragStart={() => setDragPromoId(item.id)}
                  onDragEnd={() => setDragPromoId(null)}
                  onDragOver={(e) => {
                    e.preventDefault();
                  }}
                  onDrop={() => {
                    if (!dragPromoId || dragPromoId === item.id) return;
                    const current = promoItemsSorted;
                    const fromIdx = current.findIndex((x) => x.id === dragPromoId);
                    const toIdx = current.findIndex((x) => x.id === item.id);
                    if (fromIdx === -1 || toIdx === -1) return;
                    const next = [...current];
                    const [moved] = next.splice(fromIdx, 1);
                    next.splice(toIdx, 0, moved);
                    void persistPromoOrder(next);
                  }}
                  title="Drag to reorder"
                >
                  <div className="h-28 w-full bg-muted/30">
                    <img
                      src={item.bannerUrl}
                      alt={product?.name ?? 'Promo banner'}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-foreground">{product?.name ?? item.productId}</p>
                        <p className="mt-1 text-xs text-muted-foreground">Priority: {item.sortOrder ?? 0}</p>
                      </div>
                      <span className="cursor-grab select-none rounded-md border border-border bg-muted/40 px-2 py-1 text-xs text-muted-foreground">
                        Drag
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <AdminStatusBadge
                        domain="payment"
                        status={item.active ? 'succeeded' : 'cancelled'}
                        label={item.active ? 'Active' : 'Inactive'}
                      />
                      <span className="text-xs text-muted-foreground">
                        Source: {item.source.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          setEditingPromoItemId(item.id);
                          setPromoFromApplication(null);
                          setPromoDraft({
                            productId: item.productId,
                            bannerUrl: item.bannerUrl,
                            active: item.active,
                            sortOrder: item.sortOrder ?? 0,
                            source: item.source,
                          });
                          setShowPromoModal(true);
                        }}
                      >
                        <Edit className="h-4 w-4" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="flex-1 text-destructive hover:bg-destructive/5"
                        onClick={() => void deletePromoItem(item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                        Remove
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </AdminSection>

      <AdminSection title="Vendor ad applications">
        {adApplications.length === 0 ? (
          <AdminEmpty title="No ad applications yet" />
        ) : (
          <div className="space-y-3">
            {adApplications.map((application) => (
              <div key={application.id} className="rounded-lg border border-border p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <p className="font-medium text-foreground">
                      Vendor #{application.vendorId} —{' '}
                      {application.scope === 'all'
                        ? 'All products ad request'
                        : `Single product ad request (${application.productName || application.productId})`}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Submitted {new Date(application.createdAt).toLocaleString()}
                    </p>
                    {application.message ? (
                      <p className="mt-2 text-sm text-muted-foreground">{application.message}</p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <AdminStatusBadge
                      domain="payment"
                      status={
                        application.status === 'approved'
                          ? 'succeeded'
                          : application.status === 'rejected'
                            ? 'failed'
                            : 'pending'
                      }
                      label={application.status}
                    />
                    {application.status === 'pending' ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => updateAdApplicationStatus(application.id, 'approved')}
                        >
                          Approve
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => updateAdApplicationStatus(application.id, 'rejected')}
                        >
                          Reject
                        </Button>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </AdminSection>

      <AdminSection title="Discount codes" description="Promo codes shoppers can apply at checkout.">
        {promotions.length === 0 ? (
          <AdminEmpty
            title="No promotions yet"
            action={
              <Button type="button" size="sm" variant="outline" onClick={() => setShowForm(true)}>
                Add promotion
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {promotions.map((promotion) => (
              <div key={promotion.id} className="rounded-lg border border-border bg-background p-4">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                      <Tag className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-foreground">{promotion.code}</h3>
                      <p className="text-sm text-muted-foreground">{promotion.description}</p>
                    </div>
                  </div>
                  <AdminStatusBadge
                    domain="payment"
                    status={promotion.active ? 'succeeded' : 'cancelled'}
                    label={promotion.active ? 'Active' : 'Inactive'}
                  />
                </div>

                <div className="mb-4 space-y-2 border-b border-border pb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Discount</span>
                    <span className="font-medium text-foreground">
                      {promotion.discountType === 'percentage'
                        ? `${promotion.discountValue}%`
                        : `UGX ${promotion.discountValue}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Usage</span>
                    <span className="font-medium text-foreground">
                      {promotion.currentUses} / {promotion.maxUses}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Valid until</span>
                    <span className="font-medium text-foreground">
                      {new Date(promotion.validUntil).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleEdit(promotion)}
                  >
                    <Edit className="h-4 w-4" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1 text-destructive hover:bg-destructive/5"
                    onClick={() => deletePromotion(promotion.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </AdminSection>
    </AdminPage>
  );
}
