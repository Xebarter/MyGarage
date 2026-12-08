'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Loader2, Printer } from 'lucide-react';

import {
  InvoiceDocumentView,
  type InvoiceDocumentViewModel,
} from '@/components/admin/invoice-document-view';
import { Button } from '@/components/ui/button';

export default function AdminInvoicePrintPage() {
  const params = useParams<{ id: string }>();
  const id = String(params?.id ?? '');
  const [doc, setDoc] = useState<InvoiceDocumentViewModel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/admin/invoices/${encodeURIComponent(id)}`);
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || 'Failed to load document');
        const item = json.item as Record<string, unknown>;
        const lines = Array.isArray(item.lines) ? item.lines : [];
        if (!cancelled) {
          setDoc({
            documentType: item.documentType === 'receipt' ? 'receipt' : 'invoice',
            documentNumber: (item.documentNumber as string | null) ?? null,
            status: (item.status as InvoiceDocumentViewModel['status']) ?? 'draft',
            customerName: String(item.customerName ?? ''),
            customerEmail: String(item.customerEmail ?? ''),
            customerPhone: String(item.customerPhone ?? ''),
            customerAddress: String(item.customerAddress ?? ''),
            issueDate: (item.issueDate as string | null) ?? null,
            dueDate: (item.dueDate as string | null) ?? null,
            paidAt: (item.paidAt as string | null) ?? null,
            paymentMethod: (item.paymentMethod as string | null) ?? null,
            paymentReference: String(item.paymentReference ?? ''),
            notes: String(item.notes ?? ''),
            subtotalAmount: Number(item.subtotalAmount ?? 0),
            discountAmount: Number(item.discountAmount ?? 0),
            taxAmount: Number(item.taxAmount ?? 0),
            totalAmount: Number(item.totalAmount ?? 0),
            linkedInvoiceId: (item.linkedInvoiceId as string | null) ?? null,
            lines: lines.map((raw) => {
              const line = raw as Record<string, unknown>;
              return {
                description: String(line.description ?? ''),
                sku: line.sku == null ? null : String(line.sku),
                quantity: Number(line.quantity ?? 0),
                unitAmount: Number(line.unitAmount ?? 0),
                lineDiscountAmount: Number(line.lineDiscountAmount ?? 0),
                lineTotalAmount: Number(line.lineTotalAmount ?? 0),
              };
            }),
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load document');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!doc) return;
    const t = window.setTimeout(() => window.print(), 400);
    return () => window.clearTimeout(t);
  }, [doc]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="mx-auto max-w-lg space-y-4 px-4 py-16 text-center">
        <p className="text-lg font-semibold">Couldn’t load print view</p>
        <p className="text-sm text-muted-foreground">{error ?? 'Not found'}</p>
        <Button asChild variant="outline">
          <Link href="/admin/invoices">Back</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-6 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-4 flex max-w-4xl items-center justify-between gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href={`/admin/invoices/${id}`}>Back to editor</Link>
        </Button>
        <Button type="button" size="sm" onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Print
        </Button>
      </div>
      <div className="mx-auto max-w-4xl">
        <InvoiceDocumentView doc={doc} className="print:rounded-none print:border-0 print:shadow-none" />
      </div>
      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            background: white !important;
          }
        }
      `}</style>
    </div>
  );
}
