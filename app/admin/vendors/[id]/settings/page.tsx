'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AlertTriangle, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Vendor } from '@/lib/db';
import { AdminListSkeleton, AdminPageHeader, AdminSection } from '@/components/admin/ui';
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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

type VendorForm = {
  name: string;
  email: string;
  phone: string;
  address: string;
  rating: string;
  vendorVerified: boolean;
  servicesVerified: boolean;
};

export default function VendorSettingsPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [form, setForm] = useState<VendorForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  useEffect(() => {
    async function fetchVendor() {
      try {
        const response = await fetch(`/api/vendors/${id}`);
        if (!response.ok) return;

        const data: Vendor = await response.json();
        setVendor(data);
        setForm({
          name: data.name,
          email: data.email,
          phone: data.phone,
          address: data.address,
          rating: String(data.rating),
          vendorVerified: Boolean(data.vendorVerified),
          servicesVerified: Boolean(data.servicesVerified),
        });
      } catch (error) {
        console.error('Failed to fetch vendor settings:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchVendor();
  }, [id]);

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || saving) return;

    setSaving(true);
    try {
      const response = await fetch(`/api/vendors/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          rating: Number(form.rating),
        }),
      });
      if (!response.ok) throw new Error('Failed to save vendor settings');

      const updatedVendor = await response.json();
      setVendor(updatedVendor);
      toast.success('Vendor settings updated.');
    } catch (error) {
      console.error('Failed to save vendor settings:', error);
      toast.error('Failed to save settings. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteCurrentVendor() {
    if (deleting) return;

    setDeleting(true);
    try {
      const response = await fetch(`/api/vendors/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete vendor');

      setDeleteDialogOpen(false);
      router.push('/admin/vendors');
      router.refresh();
    } catch (error) {
      console.error('Failed to delete vendor:', error);
      toast.error('Failed to delete vendor. Please try again.');
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <AdminPageHeader title="Settings" description="Loading…" />
        <AdminListSkeleton rows={4} />
      </div>
    );
  }

  if (!form || !vendor) {
    return (
      <AdminPageHeader
        title="Settings"
        description="Vendor not found."
      />
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Vendor settings"
        description={`Update profile details for ${vendor.name}.`}
      />

      <AdminSection title="Profile" description="Contact and display information.">
        <form onSubmit={saveSettings} className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="vendor-name">Business name</Label>
            <Input
              id="vendor-name"
              required
              type="text"
              value={form.name}
              onChange={(event) =>
                setForm((current) => (current ? { ...current, name: event.target.value } : current))
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vendor-email">Email</Label>
            <Input
              id="vendor-email"
              required
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm((current) => (current ? { ...current, email: event.target.value } : current))
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vendor-phone">Phone</Label>
            <Input
              id="vendor-phone"
              required
              type="text"
              value={form.phone}
              onChange={(event) =>
                setForm((current) => (current ? { ...current, phone: event.target.value } : current))
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vendor-rating">Rating (0–5)</Label>
            <Input
              id="vendor-rating"
              required
              min={0}
              max={5}
              step={0.1}
              type="number"
              value={form.rating}
              onChange={(event) =>
                setForm((current) => (current ? { ...current, rating: event.target.value } : current))
              }
            />
          </div>
          <div className="space-y-2 lg:col-span-2">
            <Label htmlFor="vendor-address">Address</Label>
            <Input
              id="vendor-address"
              required
              type="text"
              value={form.address}
              onChange={(event) =>
                setForm((current) => (current ? { ...current, address: event.target.value } : current))
              }
            />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-lg border border-border px-4 py-3 lg:col-span-2">
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">Vendor portal</p>
              <p className="text-xs text-muted-foreground">Allow access to `/vendor/*` dashboards.</p>
            </div>
            <Switch
              checked={form.vendorVerified}
              onCheckedChange={(checked) =>
                setForm((current) => (current ? { ...current, vendorVerified: checked } : current))
              }
              aria-label="Vendor portal active"
            />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-lg border border-border px-4 py-3 lg:col-span-2">
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">Service-provider portal</p>
              <p className="text-xs text-muted-foreground">Allow access to `/services/*` dashboards.</p>
            </div>
            <Switch
              checked={form.servicesVerified}
              onCheckedChange={(checked) =>
                setForm((current) => (current ? { ...current, servicesVerified: checked } : current))
              }
              aria-label="Service-provider portal active"
            />
          </div>

          <div className="lg:col-span-2">
            <Button type="submit" disabled={saving} className="gap-2">
              <Save className="h-4 w-4" />
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </AdminSection>

      <AdminSection
        title="Danger zone"
        description="Permanently remove this vendor and related catalog associations."
        className="border-destructive/25"
      >
        <div className="flex gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />
          <p className="text-sm text-muted-foreground">
            Deleting a vendor removes that vendor and related catalog/order associations from this mock database.
          </p>
        </div>
        <Button
          type="button"
          variant="destructive"
          className="mt-4 gap-2"
          disabled={deleting}
          onClick={() => setDeleteDialogOpen(true)}
        >
          <Trash2 className="h-4 w-4" />
          Delete vendor
        </Button>
      </AdminSection>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this vendor?</AlertDialogTitle>
            <AlertDialogDescription>
              This will also remove products and vendor-linked order items. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                void deleteCurrentVendor();
              }}
            >
              {deleting ? 'Deleting…' : 'Delete vendor'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}