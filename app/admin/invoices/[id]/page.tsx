'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import {
  InvoiceComposer,
  composerDocFromApi,
  type ComposerDoc,
} from '@/components/admin/invoice-composer';
import { AdminPage } from '@/components/admin/ui';
import { Button } from '@/components/ui/button';

export default function AdminInvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const id = String(params?.id ?? '');
  const [doc, setDoc] = useState<ComposerDoc | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/admin/invoices/${encodeURIComponent(id)}`);
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || 'Failed to load document');
        if (!cancelled) setDoc(composerDocFromApi(json.item));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load document';
        if (!cancelled) {
          setError(message);
          toast.error(message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <AdminPage className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </AdminPage>
    );
  }

  if (error || !doc) {
    return (
      <AdminPage narrow className="space-y-4 py-16 text-center">
        <p className="text-lg font-semibold tracking-tight">Couldn’t open document</p>
        <p className="text-sm text-muted-foreground">{error ?? 'Not found'}</p>
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/invoices">Back to list</Link>
        </Button>
      </AdminPage>
    );
  }

  return (
    <AdminPage>
      <InvoiceComposer mode="edit" initial={doc} />
    </AdminPage>
  );
}
