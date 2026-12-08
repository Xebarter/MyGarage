'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Ban,
  CircleCheckBig,
  Eye,
  FileOutput,
  Loader2,
  Mail,
  Plus,
  Printer,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

import { InvoiceDocumentView } from '@/components/admin/invoice-document-view';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { formatUgx } from '@/lib/format-ugx';
import { computeInvoiceTotals } from '@/lib/invoices/totals';
import {
  ADMIN_INVOICE_PAYMENT_METHODS,
  type AdminInvoiceDocumentType,
  type AdminInvoicePaymentMethod,
} from '@/lib/invoices/types';
import { cn } from '@/lib/utils';

export type ComposerLine = {
  key: string;
  productId: string | null;
  description: string;
  sku: string;
  quantity: string;
  unitAmount: string;
  lineDiscountAmount: string;
};

export type ComposerDoc = {
  id?: string;
  documentType: AdminInvoiceDocumentType;
  documentNumber?: string | null;
  status?: 'draft' | 'issued' | 'paid' | 'void';
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string;
  discountAmount: string;
  taxAmount: string;
  issueDate: string;
  dueDate: string;
  paymentMethod: AdminInvoicePaymentMethod | '';
  paymentReference: string;
  notes: string;
  internalNotes: string;
  emailedAt?: string | null;
  emailTo?: string;
  paidAt?: string | null;
  linkedInvoiceId?: string | null;
  lines: ComposerLine[];
};

type ClientHit = {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
};

type ProductHit = {
  id: string;
  name: string;
  sku: string | null;
  price: number;
};

type Props = {
  initial: ComposerDoc;
  mode: 'create' | 'edit';
};

function newLine(partial?: Partial<ComposerLine>): ComposerLine {
  return {
    key: `line-${crypto.randomUUID()}`,
    productId: null,
    description: '',
    sku: '',
    quantity: '1',
    unitAmount: '0',
    lineDiscountAmount: '0',
    ...partial,
  };
}

export function emptyComposerDoc(documentType: AdminInvoiceDocumentType = 'invoice'): ComposerDoc {
  return {
    documentType,
    customerId: '',
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    customerAddress: '',
    discountAmount: '0',
    taxAmount: '0',
    issueDate: '',
    dueDate: '',
    paymentMethod: '',
    paymentReference: '',
    notes: '',
    internalNotes: '',
    lines: [newLine()],
  };
}

export function composerDocFromApi(item: Record<string, unknown>): ComposerDoc {
  const lines = Array.isArray(item.lines) ? item.lines : [];
  return {
    id: String(item.id),
    documentType: item.documentType === 'receipt' ? 'receipt' : 'invoice',
    documentNumber: (item.documentNumber as string | null) ?? null,
    status: (item.status as ComposerDoc['status']) ?? 'draft',
    customerId: String(item.customerId ?? ''),
    customerName: String(item.customerName ?? ''),
    customerEmail: String(item.customerEmail ?? ''),
    customerPhone: String(item.customerPhone ?? ''),
    customerAddress: String(item.customerAddress ?? ''),
    discountAmount: String(item.discountAmount ?? 0),
    taxAmount: String(item.taxAmount ?? 0),
    issueDate: String(item.issueDate ?? ''),
    dueDate: String(item.dueDate ?? ''),
    paymentMethod: (item.paymentMethod as AdminInvoicePaymentMethod | null) ?? '',
    paymentReference: String(item.paymentReference ?? ''),
    notes: String(item.notes ?? ''),
    internalNotes: String(item.internalNotes ?? ''),
    emailedAt: (item.emailedAt as string | null) ?? null,
    emailTo: String(item.emailTo ?? ''),
    paidAt: (item.paidAt as string | null) ?? null,
    linkedInvoiceId: (item.linkedInvoiceId as string | null) ?? null,
    lines:
      lines.length > 0
        ? lines.map((raw) => {
            const line = raw as Record<string, unknown>;
            return newLine({
              productId: line.productId == null ? null : String(line.productId),
              description: String(line.description ?? ''),
              sku: String(line.sku ?? ''),
              quantity: String(line.quantity ?? 1),
              unitAmount: String(line.unitAmount ?? 0),
              lineDiscountAmount: String(line.lineDiscountAmount ?? 0),
            });
          })
        : [newLine()],
  };
}

function toPayload(doc: ComposerDoc) {
  return {
    documentType: doc.documentType,
    customerId: doc.customerId || null,
    customerName: doc.customerName,
    customerEmail: doc.customerEmail,
    customerPhone: doc.customerPhone,
    customerAddress: doc.customerAddress,
    discountAmount: Number(doc.discountAmount || 0),
    taxAmount: Number(doc.taxAmount || 0),
    issueDate: doc.issueDate || null,
    dueDate: doc.dueDate || null,
    paymentMethod: doc.paymentMethod || null,
    paymentReference: doc.paymentReference,
    notes: doc.notes,
    internalNotes: doc.internalNotes,
    lines: doc.lines.map((line) => ({
      productId: line.productId,
      description: line.description,
      sku: line.sku || null,
      quantity: Number(line.quantity || 0),
      unitAmount: Number(line.unitAmount || 0),
      lineDiscountAmount: Number(line.lineDiscountAmount || 0),
    })),
  };
}

function statusBadgeClass(status: NonNullable<ComposerDoc['status']>) {
  if (status === 'draft') return 'border-border/80 bg-muted/70 text-muted-foreground';
  if (status === 'issued') return 'border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-100';
  if (status === 'paid') return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100';
  return 'border-rose-500/30 bg-rose-500/10 text-rose-900 dark:text-rose-100';
}

export function InvoiceComposer({ initial, mode }: Props) {
  const router = useRouter();
  const [doc, setDoc] = useState<ComposerDoc>(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [clientQ, setClientQ] = useState('');
  const [clientHits, setClientHits] = useState<ClientHit[]>([]);
  const [productQ, setProductQ] = useState('');
  const [productHits, setProductHits] = useState<ProductHit[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);

  const status = doc.status ?? 'draft';
  const editable = status === 'draft';

  const liveTotals = useMemo(() => {
    try {
      return computeInvoiceTotals(
        doc.lines.map((line) => ({
          productId: line.productId,
          description: line.description || 'Item',
          sku: line.sku || null,
          quantity: Number(line.quantity || 0) || 1,
          unitAmount: Number(line.unitAmount || 0),
          lineDiscountAmount: Number(line.lineDiscountAmount || 0),
        })),
        Number(doc.discountAmount || 0),
        Number(doc.taxAmount || 0),
      );
    } catch {
      return null;
    }
  }, [doc]);

  const searchClients = useCallback(async (q: string) => {
    if (!q.trim()) {
      setClientHits([]);
      return;
    }
    try {
      const res = await fetch(`/api/admin/clients?q=${encodeURIComponent(q.trim())}`);
      if (!res.ok) return;
      const json = await res.json();
      const items = Array.isArray(json.clients)
        ? json.clients
        : Array.isArray(json.items)
          ? json.items
          : Array.isArray(json)
            ? json
            : [];
      setClientHits(
        items.slice(0, 8).map((c: Record<string, unknown>) => ({
          id: String(c.id ?? ''),
          name: String(c.name ?? ''),
          email: String(c.email ?? ''),
          phone: String(c.phone ?? ''),
          address: String(c.address ?? ''),
        })),
      );
    } catch {
      /* ignore */
    }
  }, []);

  const searchProducts = useCallback(async (q: string) => {
    try {
      const res = await fetch(`/api/admin/invoices/product-search?q=${encodeURIComponent(q.trim())}`);
      if (!res.ok) return;
      const json = await res.json();
      setProductHits(Array.isArray(json.items) ? json.items : []);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void searchClients(clientQ), 250);
    return () => window.clearTimeout(t);
  }, [clientQ, searchClients]);

  useEffect(() => {
    const t = window.setTimeout(() => void searchProducts(productQ), 250);
    return () => window.clearTimeout(t);
  }, [productQ, searchProducts]);

  const patch = <K extends keyof ComposerDoc>(key: K, value: ComposerDoc[K]) => {
    setDoc((prev) => ({ ...prev, [key]: value }));
  };

  const patchLine = (key: string, updates: Partial<ComposerLine>) => {
    setDoc((prev) => ({
      ...prev,
      lines: prev.lines.map((line) => (line.key === key ? { ...line, ...updates } : line)),
    }));
  };

  const run = async (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    try {
      await fn();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Action failed');
    } finally {
      setBusy(null);
    }
  };

  const saveDraft = () =>
    run('save', async () => {
      const payload = toPayload(doc);
      const res = await fetch(mode === 'create' ? '/api/admin/invoices' : `/api/admin/invoices/${doc.id}`, {
        method: mode === 'create' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Save failed');
      toast.success(mode === 'create' ? 'Draft created' : 'Draft saved');
      if (mode === 'create') {
        router.replace(`/admin/invoices/${json.item.id}`);
      } else {
        setDoc(composerDocFromApi(json.item));
      }
    });

  const saveMeta = () =>
    run('save', async () => {
      if (!doc.id) throw new Error('Save the document first');
      const res = await fetch(`/api/admin/invoices/${doc.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes: doc.notes,
          internalNotes: doc.internalNotes,
          paymentMethod: doc.paymentMethod || null,
          paymentReference: doc.paymentReference,
          dueDate: doc.dueDate || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Save failed');
      toast.success('Details saved');
      setDoc(composerDocFromApi(json.item));
    });

  const issue = () =>
    run('issue', async () => {
      if (mode === 'create' || !doc.id) {
        const createRes = await fetch('/api/admin/invoices', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(toPayload(doc)),
        });
        const created = await createRes.json().catch(() => ({}));
        if (!createRes.ok) throw new Error(created.error || 'Create failed');
        const issueRes = await fetch(`/api/admin/invoices/${created.item.id}/issue`, {
          method: 'POST',
        });
        const issued = await issueRes.json().catch(() => ({}));
        if (!issueRes.ok) throw new Error(issued.error || 'Issue failed');
        toast.success('Document issued');
        router.replace(`/admin/invoices/${issued.item.id}`);
        return;
      }
      if (editable) {
        const saveRes = await fetch(`/api/admin/invoices/${doc.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(toPayload(doc)),
        });
        const saved = await saveRes.json().catch(() => ({}));
        if (!saveRes.ok) throw new Error(saved.error || 'Save failed');
      }
      const issueRes = await fetch(`/api/admin/invoices/${doc.id}/issue`, { method: 'POST' });
      const issued = await issueRes.json().catch(() => ({}));
      if (!issueRes.ok) throw new Error(issued.error || 'Issue failed');
      toast.success('Document issued');
      setDoc(composerDocFromApi(issued.item));
    });

  const markPaid = (createReceipt: boolean) =>
    run('paid', async () => {
      if (!doc.id) throw new Error('Save the document first');
      const res = await fetch(`/api/admin/invoices/${doc.id}/mark-paid`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          createReceipt,
          paymentMethod: doc.paymentMethod || null,
          paymentReference: doc.paymentReference,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Mark paid failed');
      toast.success(createReceipt ? 'Marked paid and receipt created' : 'Marked paid');
      setDoc(composerDocFromApi(json.item));
      if (json.receipt?.id) {
        router.push(`/admin/invoices/${json.receipt.id}`);
      }
    });

  const voidDoc = () =>
    run('void', async () => {
      if (!doc.id) return;
      const res = await fetch(`/api/admin/invoices/${doc.id}/void`, { method: 'POST' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Void failed');
      toast.success('Document voided');
      setDoc(composerDocFromApi(json.item));
    });

  const emailDoc = () =>
    run('email', async () => {
      if (!doc.id) throw new Error('Save and issue the document first');
      const res = await fetch(`/api/admin/invoices/${doc.id}/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: doc.customerEmail }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Email failed');
      toast.success(`Emailed to ${json.emailedTo}`);
      setDoc(composerDocFromApi(json.item));
    });

  const previewModel = {
    documentType: doc.documentType,
    documentNumber: doc.documentNumber ?? null,
    status,
    customerName: doc.customerName,
    customerEmail: doc.customerEmail,
    customerPhone: doc.customerPhone,
    customerAddress: doc.customerAddress,
    issueDate: doc.issueDate || null,
    dueDate: doc.dueDate || null,
    paidAt: doc.paidAt ?? null,
    paymentMethod: doc.paymentMethod || null,
    paymentReference: doc.paymentReference,
    notes: doc.notes,
    subtotalAmount: liveTotals?.subtotalAmount ?? 0,
    discountAmount: liveTotals?.discountAmount ?? Number(doc.discountAmount || 0),
    taxAmount: liveTotals?.taxAmount ?? Number(doc.taxAmount || 0),
    totalAmount: liveTotals?.totalAmount ?? 0,
    linkedInvoiceId: doc.linkedInvoiceId ?? null,
    lines: (liveTotals?.lines ?? []).map((line) => ({
      description: line.description,
      sku: line.sku,
      quantity: line.quantity,
      unitAmount: line.unitAmount,
      lineDiscountAmount: line.lineDiscountAmount,
      lineTotalAmount: line.lineTotalAmount,
    })),
  };

  const primaryAction = editable
    ? { label: doc.documentType === 'receipt' ? 'Issue receipt' : 'Issue invoice', run: () => void issue(), busy: 'issue' as const }
    : doc.documentType === 'invoice' && status === 'issued'
      ? { label: 'Mark paid', run: () => void markPaid(false), busy: 'paid' as const }
      : null;

  return (
    <div className="pb-28">
      <div className="mb-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="rounded-full px-2 text-muted-foreground">
            <Link href="/admin/invoices">
              <ArrowLeft className="h-4 w-4" />
              All invoices
            </Link>
          </Button>
          <Badge variant="outline" className={cn('capitalize', statusBadgeClass(status))}>
            {status}
          </Badge>
          {doc.documentNumber ? (
            <span className="text-sm font-medium tabular-nums text-muted-foreground">
              {doc.documentNumber}
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">
              {mode === 'create'
                ? doc.documentType === 'receipt'
                  ? 'New receipt'
                  : 'New invoice'
                : doc.documentNumber || 'Untitled draft'}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Add the customer, line items, and amounts. Preview anytime before sending.
            </p>
          </div>

          {mode === 'create' || editable ? (
            <div className="inline-flex rounded-full border border-border/70 bg-card p-1 shadow-sm">
              {(['invoice', 'receipt'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  disabled={!editable || mode === 'edit'}
                  onClick={() => patch('documentType', type)}
                  className={cn(
                    'rounded-full px-4 py-1.5 text-sm font-medium capitalize transition',
                    doc.documentType === type
                      ? 'bg-foreground text-background'
                      : 'text-muted-foreground hover:text-foreground',
                    (!editable || mode === 'edit') && 'opacity-60',
                  )}
                >
                  {type}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-border/60 bg-card/95 p-5 shadow-[0_8px_30px_rgba(24,40,28,0.04)] md:p-6">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold tracking-tight">Customer</h2>
                <p className="text-xs text-muted-foreground">Search a client or enter walk-in details</p>
              </div>
            </div>

            {editable ? (
              <div className="relative mb-4">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="rounded-xl border-border/70 bg-background pl-9"
                  value={clientQ}
                  onChange={(e) => setClientQ(e.target.value)}
                  placeholder="Find by name, email, or phone"
                />
                {clientHits.length > 0 ? (
                  <div className="absolute z-20 mt-1.5 max-h-56 w-full overflow-auto rounded-xl border border-border/70 bg-popover shadow-xl">
                    {clientHits.map((hit) => (
                      <button
                        key={hit.id}
                        type="button"
                        className="block w-full px-3.5 py-2.5 text-left text-sm transition hover:bg-muted"
                        onClick={() => {
                          setDoc((prev) => ({
                            ...prev,
                            customerId: hit.id,
                            customerName: hit.name,
                            customerEmail: hit.email,
                            customerPhone: hit.phone,
                            customerAddress: hit.address,
                          }));
                          setClientQ('');
                          setClientHits([]);
                        }}
                      >
                        <span className="font-medium">{hit.name}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {[hit.email, hit.phone].filter(Boolean).join(' · ')}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs text-muted-foreground">Name</Label>
                <Input
                  className="rounded-xl"
                  value={doc.customerName}
                  disabled={!editable}
                  onChange={(e) => patch('customerName', e.target.value)}
                  placeholder="Customer or business name"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Email</Label>
                <Input
                  className="rounded-xl"
                  type="email"
                  value={doc.customerEmail}
                  disabled={!editable}
                  onChange={(e) => patch('customerEmail', e.target.value)}
                  placeholder="For PDF delivery"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Phone</Label>
                <Input
                  className="rounded-xl"
                  value={doc.customerPhone}
                  disabled={!editable}
                  onChange={(e) => patch('customerPhone', e.target.value)}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs text-muted-foreground">Address</Label>
                <Textarea
                  className="min-h-[72px] rounded-xl"
                  value={doc.customerAddress}
                  disabled={!editable}
                  onChange={(e) => patch('customerAddress', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Issue date</Label>
                <Input
                  className="rounded-xl"
                  type="date"
                  value={doc.issueDate}
                  disabled={!editable}
                  onChange={(e) => patch('issueDate', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Due date</Label>
                <Input
                  className="rounded-xl"
                  type="date"
                  value={doc.dueDate}
                  disabled={status === 'void'}
                  onChange={(e) => patch('dueDate', e.target.value)}
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-border/60 bg-card/95 p-5 shadow-[0_8px_30px_rgba(24,40,28,0.04)] md:p-6">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold tracking-tight">Line items</h2>
                <p className="text-xs text-muted-foreground">Catalog products or custom entries — amounts stay editable</p>
              </div>
              {editable ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() => setDoc((prev) => ({ ...prev, lines: [...prev.lines, newLine()] }))}
                >
                  <Plus className="h-4 w-4" />
                  Add line
                </Button>
              ) : null}
            </div>

            {editable ? (
              <div className="relative mb-4">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="rounded-xl border-border/70 bg-background pl-9"
                  value={productQ}
                  onChange={(e) => setProductQ(e.target.value)}
                  placeholder="Add from catalog — search name or SKU"
                />
                {productHits.length > 0 && productQ.trim() ? (
                  <div className="absolute z-20 mt-1.5 max-h-64 w-full overflow-auto rounded-xl border border-border/70 bg-popover shadow-xl">
                    {productHits.map((hit) => (
                      <button
                        key={hit.id}
                        type="button"
                        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm transition hover:bg-muted"
                        onClick={() => {
                          setDoc((prev) => ({
                            ...prev,
                            lines: [
                              ...prev.lines,
                              newLine({
                                productId: hit.id,
                                description: hit.name,
                                sku: hit.sku ?? '',
                                unitAmount: String(hit.price ?? 0),
                              }),
                            ],
                          }));
                          setProductQ('');
                          setProductHits([]);
                        }}
                      >
                        <span>
                          <span className="font-medium">{hit.name}</span>
                          {hit.sku ? (
                            <span className="mt-0.5 block text-xs text-muted-foreground">SKU {hit.sku}</span>
                          ) : null}
                        </span>
                        <span className="tabular-nums text-muted-foreground">{formatUgx(hit.price)}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-2">
              <div className="hidden grid-cols-[minmax(0,1.4fr)_88px_110px_110px_36px] gap-2 px-1 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground md:grid">
                <span>Description</span>
                <span className="text-right">Qty</span>
                <span className="text-right">Unit</span>
                <span className="text-right">Total</span>
                <span />
              </div>

              {doc.lines.map((line, index) => {
                const lineTotal = Math.max(
                  0,
                  Number(line.quantity || 0) * Number(line.unitAmount || 0) -
                    Number(line.lineDiscountAmount || 0),
                );
                return (
                  <div
                    key={line.key}
                    className="rounded-xl border border-border/50 bg-background/70 p-3 transition hover:border-border md:grid md:grid-cols-[minmax(0,1.4fr)_88px_110px_110px_36px] md:items-start md:gap-2 md:border-0 md:bg-transparent md:p-0 md:hover:border-0"
                  >
                    <div className="space-y-2">
                      <Input
                        className="rounded-lg"
                        value={line.description}
                        disabled={!editable}
                        onChange={(e) => patchLine(line.key, { description: e.target.value })}
                        placeholder={`Item ${index + 1}`}
                      />
                      <div className="flex gap-2">
                        <Input
                          className="rounded-lg"
                          value={line.sku}
                          disabled={!editable}
                          onChange={(e) => patchLine(line.key, { sku: e.target.value })}
                          placeholder="SKU"
                        />
                        <Input
                          className="rounded-lg"
                          type="number"
                          min="0"
                          step="any"
                          value={line.lineDiscountAmount}
                          disabled={!editable}
                          onChange={(e) => patchLine(line.key, { lineDiscountAmount: e.target.value })}
                          placeholder="Discount"
                        />
                      </div>
                    </div>
                    <div className="mt-2 md:mt-0">
                      <Label className="mb-1 block text-[11px] text-muted-foreground md:hidden">Qty</Label>
                      <Input
                        className="rounded-lg text-right tabular-nums"
                        type="number"
                        min="0.001"
                        step="any"
                        value={line.quantity}
                        disabled={!editable}
                        onChange={(e) => patchLine(line.key, { quantity: e.target.value })}
                      />
                    </div>
                    <div className="mt-2 md:mt-0">
                      <Label className="mb-1 block text-[11px] text-muted-foreground md:hidden">Unit</Label>
                      <Input
                        className="rounded-lg text-right tabular-nums"
                        type="number"
                        min="0"
                        step="any"
                        value={line.unitAmount}
                        disabled={!editable}
                        onChange={(e) => patchLine(line.key, { unitAmount: e.target.value })}
                      />
                    </div>
                    <div className="mt-2 flex h-9 items-center justify-end text-sm font-semibold tabular-nums md:mt-0">
                      {formatUgx(lineTotal)}
                    </div>
                    <div className="mt-2 flex justify-end md:mt-0">
                      {editable && doc.lines.length > 1 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 rounded-full text-muted-foreground hover:text-destructive"
                          onClick={() =>
                            setDoc((prev) => ({
                              ...prev,
                              lines: prev.lines.filter((l) => l.key !== line.key),
                            }))
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      ) : (
                        <span className="hidden md:block" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-border/60 bg-card/95 p-5 shadow-[0_8px_30px_rgba(24,40,28,0.04)] md:p-6">
            <h2 className="text-base font-semibold tracking-tight">Payment & notes</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Document discount</Label>
                <Input
                  className="rounded-xl tabular-nums"
                  type="number"
                  min="0"
                  step="any"
                  value={doc.discountAmount}
                  disabled={!editable}
                  onChange={(e) => patch('discountAmount', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Tax</Label>
                <Input
                  className="rounded-xl tabular-nums"
                  type="number"
                  min="0"
                  step="any"
                  value={doc.taxAmount}
                  disabled={!editable}
                  onChange={(e) => patch('taxAmount', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Payment method</Label>
                <Select
                  value={doc.paymentMethod || 'none'}
                  disabled={status === 'void'}
                  onValueChange={(value) =>
                    patch('paymentMethod', value === 'none' ? '' : (value as AdminInvoicePaymentMethod))
                  }
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder="Select method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Not set</SelectItem>
                    {ADMIN_INVOICE_PAYMENT_METHODS.map((method) => (
                      <SelectItem key={method} value={method}>
                        {method.replace(/_/g, ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Payment reference</Label>
                <Input
                  className="rounded-xl"
                  value={doc.paymentReference}
                  disabled={status === 'void'}
                  onChange={(e) => patch('paymentReference', e.target.value)}
                  placeholder="Txn ID / MoMo ref"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs text-muted-foreground">Customer-facing notes</Label>
                <Textarea
                  className="min-h-[80px] rounded-xl"
                  value={doc.notes}
                  disabled={status === 'void'}
                  onChange={(e) => patch('notes', e.target.value)}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs text-muted-foreground">Internal notes</Label>
                <Textarea
                  className="min-h-[64px] rounded-xl"
                  value={doc.internalNotes}
                  disabled={status === 'void'}
                  onChange={(e) => patch('internalNotes', e.target.value)}
                />
              </div>
            </div>
          </section>
        </div>

        <aside className="hidden xl:block">
          <div className="sticky top-4 space-y-4">
            <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-[0_8px_30px_rgba(24,40,28,0.04)]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Summary
              </p>
              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="tabular-nums">{formatUgx(liveTotals?.subtotalAmount ?? 0)}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Discount</span>
                  <span className="tabular-nums">{formatUgx(liveTotals?.discountAmount ?? 0)}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Tax</span>
                  <span className="tabular-nums">{formatUgx(liveTotals?.taxAmount ?? 0)}</span>
                </div>
                <div className="flex justify-between gap-4 border-t border-border/60 pt-3 text-base font-semibold">
                  <span>Total</span>
                  <span className="tabular-nums">{formatUgx(liveTotals?.totalAmount ?? 0)}</span>
                </div>
              </div>
              {doc.emailedAt ? (
                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  Last emailed {new Date(doc.emailedAt).toLocaleString()} to{' '}
                  {doc.emailTo || doc.customerEmail}
                </p>
              ) : null}
              <Button
                type="button"
                variant="outline"
                className="mt-5 w-full rounded-full"
                onClick={() => setPreviewOpen(true)}
              >
                <Eye className="h-4 w-4" />
                Preview document
              </Button>
            </div>
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-8">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Total due</p>
            <p className="truncate text-lg font-semibold tabular-nums tracking-tight">
              {formatUgx(liveTotals?.totalAmount ?? 0)}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-full xl:hidden"
              onClick={() => setPreviewOpen(true)}
            >
              <Eye className="h-4 w-4" />
              Preview
            </Button>
            {doc.id ? (
              <>
                <Button asChild variant="outline" size="sm" className="rounded-full">
                  <Link href={`/admin/invoices/${doc.id}/print`} target="_blank">
                    <Printer className="h-4 w-4" />
                    Print
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  disabled={!!busy || status === 'draft'}
                  onClick={() => void emailDoc()}
                >
                  {busy === 'email' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                  Email
                </Button>
              </>
            ) : null}
            {editable ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="rounded-full"
                disabled={!!busy}
                onClick={() => void saveDraft()}
              >
                {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save draft
              </Button>
            ) : null}
            {!editable && status !== 'void' && doc.id ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="rounded-full"
                disabled={!!busy}
                onClick={() => void saveMeta()}
              >
                {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save
              </Button>
            ) : null}
            {doc.documentType === 'invoice' && status === 'issued' && doc.id ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                disabled={!!busy}
                onClick={() => void markPaid(true)}
              >
                Paid + receipt
              </Button>
            ) : null}
            {status === 'issued' || status === 'paid' ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="rounded-full text-destructive hover:text-destructive"
                disabled={!!busy}
                onClick={() => void voidDoc()}
              >
                {busy === 'void' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ban className="h-4 w-4" />}
                Void
              </Button>
            ) : null}
            {primaryAction ? (
              <Button
                type="button"
                size="sm"
                className="rounded-full px-4 shadow-sm"
                disabled={!!busy}
                onClick={primaryAction.run}
              >
                {busy === primaryAction.busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : primaryAction.busy === 'issue' ? (
                  <FileOutput className="h-4 w-4" />
                ) : (
                  <CircleCheckBig className="h-4 w-4" />
                )}
                {primaryAction.label}
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      <Sheet open={previewOpen} onOpenChange={setPreviewOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>Document preview</SheetTitle>
            <SheetDescription>What the customer will see when you print or email.</SheetDescription>
          </SheetHeader>
          <div className="mt-4">
            <InvoiceDocumentView doc={previewModel} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
