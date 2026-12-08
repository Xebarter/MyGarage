import { createAdminClient } from '@/lib/supabase/admin';
import { computeInvoiceTotals } from '@/lib/invoices/totals';
import {
  isAdminInvoiceDocumentType,
  isAdminInvoicePaymentMethod,
  isAdminInvoiceStatus,
  type AdminInvoice,
  type AdminInvoiceDocumentType,
  type AdminInvoiceLineItem,
  type AdminInvoiceListFilters,
  type AdminInvoicePaymentMethod,
  type AdminInvoiceStats,
  type AdminInvoiceStatus,
  type AdminInvoiceUpsertInput,
} from '@/lib/invoices/types';

type InvoiceRow = {
  id: string;
  document_type: AdminInvoiceDocumentType;
  document_number: string | null;
  status: AdminInvoiceStatus;
  customer_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_address: string;
  subtotal_amount: number | string;
  discount_amount: number | string;
  tax_amount: number | string;
  total_amount: number | string;
  currency: string;
  issue_date: string | null;
  due_date: string | null;
  paid_at: string | null;
  payment_method: AdminInvoicePaymentMethod | null;
  payment_reference: string;
  notes: string;
  internal_notes: string;
  linked_invoice_id: string | null;
  emailed_at: string | null;
  email_to: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  metadata: Record<string, unknown> | null;
};

type LineRow = {
  id: string;
  invoice_id: string;
  sort_order: number;
  product_id: string | null;
  description: string;
  sku: string | null;
  quantity: number | string;
  unit_amount: number | string;
  line_discount_amount: number | string;
  line_total_amount: number | string;
  created_at: string;
};

function num(value: number | string | null | undefined): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const n = parseFloat(String(value ?? '0'));
  return Number.isFinite(n) ? n : 0;
}

function rowToLine(row: LineRow): AdminInvoiceLineItem {
  return {
    id: row.id,
    invoiceId: row.invoice_id,
    sortOrder: row.sort_order ?? 0,
    productId: row.product_id,
    description: row.description,
    sku: row.sku,
    quantity: num(row.quantity),
    unitAmount: num(row.unit_amount),
    lineDiscountAmount: num(row.line_discount_amount),
    lineTotalAmount: num(row.line_total_amount),
    createdAt: new Date(row.created_at),
  };
}

function rowToInvoice(row: InvoiceRow, lines: AdminInvoiceLineItem[] = []): AdminInvoice {
  return {
    id: row.id,
    documentType: row.document_type,
    documentNumber: row.document_number,
    status: row.status,
    customerId: row.customer_id,
    customerName: row.customer_name ?? '',
    customerEmail: row.customer_email ?? '',
    customerPhone: row.customer_phone ?? '',
    customerAddress: row.customer_address ?? '',
    subtotalAmount: num(row.subtotal_amount),
    discountAmount: num(row.discount_amount),
    taxAmount: num(row.tax_amount),
    totalAmount: num(row.total_amount),
    currency: 'UGX',
    issueDate: row.issue_date,
    dueDate: row.due_date,
    paidAt: row.paid_at ? new Date(row.paid_at) : null,
    paymentMethod: row.payment_method,
    paymentReference: row.payment_reference ?? '',
    notes: row.notes ?? '',
    internalNotes: row.internal_notes ?? '',
    linkedInvoiceId: row.linked_invoice_id,
    emailedAt: row.emailed_at ? new Date(row.emailed_at) : null,
    emailTo: row.email_to ?? '',
    createdBy: row.created_by,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
    metadata: (row.metadata && typeof row.metadata === 'object' ? row.metadata : {}) as Record<
      string,
      unknown
    >,
    lines,
  };
}

export function serializeAdminInvoice(doc: AdminInvoice) {
  return {
    ...doc,
    paidAt: doc.paidAt?.toISOString() ?? null,
    emailedAt: doc.emailedAt?.toISOString() ?? null,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
    lines: doc.lines.map((line) => ({
      ...line,
      createdAt: line.createdAt.toISOString(),
    })),
  };
}

function sanitizeSearch(raw: string): string {
  return raw.replace(/[%_,()]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

async function fetchLines(invoiceIds: string[]): Promise<Map<string, AdminInvoiceLineItem[]>> {
  const map = new Map<string, AdminInvoiceLineItem[]>();
  if (invoiceIds.length === 0) return map;
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('admin_invoice_line_items')
    .select('*')
    .in('invoice_id', invoiceIds)
    .order('sort_order', { ascending: true });
  if (error) throw new Error(`Failed to load invoice lines: ${error.message}`);
  for (const row of (data as LineRow[] | null) ?? []) {
    const list = map.get(row.invoice_id) ?? [];
    list.push(rowToLine(row));
    map.set(row.invoice_id, list);
  }
  return map;
}

async function replaceLines(
  invoiceId: string,
  lines: ReturnType<typeof computeInvoiceTotals>['lines'],
): Promise<AdminInvoiceLineItem[]> {
  const supabase = createAdminClient();
  const { error: delError } = await supabase
    .from('admin_invoice_line_items')
    .delete()
    .eq('invoice_id', invoiceId);
  if (delError) throw new Error(`Failed to clear invoice lines: ${delError.message}`);

  const rows = lines.map((line) => ({
    id: `ail-${crypto.randomUUID()}`,
    invoice_id: invoiceId,
    sort_order: line.sortOrder,
    product_id: line.productId,
    description: line.description,
    sku: line.sku,
    quantity: line.quantity,
    unit_amount: line.unitAmount,
    line_discount_amount: line.lineDiscountAmount,
    line_total_amount: line.lineTotalAmount,
  }));

  const { data, error } = await supabase.from('admin_invoice_line_items').insert(rows).select('*');
  if (error) throw new Error(`Failed to save invoice lines: ${error.message}`);
  return ((data as LineRow[] | null) ?? []).map(rowToLine);
}

function normalizeUpsert(input: AdminInvoiceUpsertInput) {
  if (!isAdminInvoiceDocumentType(input.documentType)) {
    throw new Error('Invalid document type');
  }
  const customerName = String(input.customerName ?? '').trim();
  if (!customerName) throw new Error('Customer name is required');

  const paymentMethod = input.paymentMethod
    ? isAdminInvoicePaymentMethod(input.paymentMethod)
      ? input.paymentMethod
      : null
    : null;
  if (input.paymentMethod && !paymentMethod) throw new Error('Invalid payment method');

  const totals = computeInvoiceTotals(
    input.lines,
    input.discountAmount ?? 0,
    input.taxAmount ?? 0,
  );

  return {
    documentType: input.documentType,
    customerId: input.customerId?.trim() || null,
    customerName,
    customerEmail: String(input.customerEmail ?? '').trim(),
    customerPhone: String(input.customerPhone ?? '').trim(),
    customerAddress: String(input.customerAddress ?? '').trim(),
    issueDate: input.issueDate?.trim() || null,
    dueDate: input.dueDate?.trim() || null,
    paymentMethod,
    paymentReference: String(input.paymentReference ?? '').trim(),
    notes: String(input.notes ?? '').trim(),
    internalNotes: String(input.internalNotes ?? '').trim(),
    totals,
  };
}

export async function listAdminInvoices(
  filters: AdminInvoiceListFilters = {},
): Promise<{ items: AdminInvoice[]; total: number }> {
  const supabase = createAdminClient();
  const limit = Math.min(200, Math.max(1, filters.limit ?? 50));
  const offset = Math.max(0, filters.offset ?? 0);
  const search = sanitizeSearch(filters.search ?? '');

  let query = supabase
    .from('admin_invoices')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (filters.documentType && filters.documentType !== 'all') {
    query = query.eq('document_type', filters.documentType);
  }
  if (filters.status && filters.status !== 'all') {
    query = query.eq('status', filters.status);
  }
  if (filters.from) query = query.gte('created_at', `${filters.from}T00:00:00.000Z`);
  if (filters.to) query = query.lte('created_at', `${filters.to}T23:59:59.999Z`);
  if (search) {
    const pattern = `%${search}%`;
    query = query.or(
      [
        `document_number.ilike.${pattern}`,
        `customer_name.ilike.${pattern}`,
        `customer_email.ilike.${pattern}`,
        `customer_phone.ilike.${pattern}`,
      ].join(','),
    );
  }

  const { data, error, count } = await query;
  if (error) throw new Error(`Failed to list invoices: ${error.message}`);

  const rows = (data as InvoiceRow[] | null) ?? [];
  const linesMap = await fetchLines(rows.map((r) => r.id));
  return {
    items: rows.map((row) => rowToInvoice(row, linesMap.get(row.id) ?? [])),
    total: count ?? rows.length,
  };
}

export async function getAdminInvoiceStats(): Promise<AdminInvoiceStats> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('admin_invoices')
    .select('status, total_amount');
  if (error) throw new Error(`Failed to load invoice stats: ${error.message}`);

  const stats: AdminInvoiceStats = {
    total: 0,
    draft: 0,
    issued: 0,
    paid: 0,
    void: 0,
    draftTotal: 0,
    issuedTotal: 0,
    paidTotal: 0,
  };

  for (const row of (data as Array<{ status: string; total_amount: number | string }> | null) ?? []) {
    stats.total += 1;
    const amount = num(row.total_amount);
    if (row.status === 'draft') {
      stats.draft += 1;
      stats.draftTotal += amount;
    } else if (row.status === 'issued') {
      stats.issued += 1;
      stats.issuedTotal += amount;
    } else if (row.status === 'paid') {
      stats.paid += 1;
      stats.paidTotal += amount;
    } else if (row.status === 'void') {
      stats.void += 1;
    }
  }
  return stats;
}

export async function getAdminInvoiceById(id: string): Promise<AdminInvoice | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase.from('admin_invoices').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(`Failed to load invoice: ${error.message}`);
  if (!data) return null;
  const linesMap = await fetchLines([id]);
  return rowToInvoice(data as InvoiceRow, linesMap.get(id) ?? []);
}

export async function createAdminInvoice(
  input: AdminInvoiceUpsertInput,
  createdBy?: string | null,
): Promise<AdminInvoice> {
  const normalized = normalizeUpsert(input);
  const supabase = createAdminClient();
  const id = `ainv-${crypto.randomUUID()}`;
  // Drafts for both types; issuing a receipt flips it to paid and allocates RCP-#.
  const initialStatus: AdminInvoiceStatus = 'draft';

  const { data, error } = await supabase
    .from('admin_invoices')
    .insert({
      id,
      document_type: normalized.documentType,
      document_number: null,
      status: initialStatus,
      customer_id: normalized.customerId,
      customer_name: normalized.customerName,
      customer_email: normalized.customerEmail,
      customer_phone: normalized.customerPhone,
      customer_address: normalized.customerAddress,
      subtotal_amount: normalized.totals.subtotalAmount,
      discount_amount: normalized.totals.discountAmount,
      tax_amount: normalized.totals.taxAmount,
      total_amount: normalized.totals.totalAmount,
      currency: 'UGX',
      issue_date: normalized.issueDate,
      due_date: normalized.dueDate,
      paid_at: null,
      payment_method: normalized.paymentMethod,
      payment_reference: normalized.paymentReference,
      notes: normalized.notes,
      internal_notes: normalized.internalNotes,
      created_by: createdBy?.trim() || null,
      metadata: {},
    })
    .select('*')
    .single();

  if (error) throw new Error(`Failed to create invoice: ${error.message}`);

  const lines = await replaceLines(id, normalized.totals.lines);
  return rowToInvoice(data as InvoiceRow, lines);
}

export async function updateAdminInvoice(
  id: string,
  input: AdminInvoiceUpsertInput,
): Promise<AdminInvoice> {
  const existing = await getAdminInvoiceById(id);
  if (!existing) throw new Error('Document not found');
  if (existing.status !== 'draft') {
    throw new Error('Only draft documents can be fully edited');
  }

  const normalized = normalizeUpsert({
    ...input,
    documentType: existing.documentType,
  });
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from('admin_invoices')
    .update({
      customer_id: normalized.customerId,
      customer_name: normalized.customerName,
      customer_email: normalized.customerEmail,
      customer_phone: normalized.customerPhone,
      customer_address: normalized.customerAddress,
      subtotal_amount: normalized.totals.subtotalAmount,
      discount_amount: normalized.totals.discountAmount,
      tax_amount: normalized.totals.taxAmount,
      total_amount: normalized.totals.totalAmount,
      issue_date: normalized.issueDate,
      due_date: normalized.dueDate,
      payment_method: normalized.paymentMethod,
      payment_reference: normalized.paymentReference,
      notes: normalized.notes,
      internal_notes: normalized.internalNotes,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(`Failed to update invoice: ${error.message}`);
  const lines = await replaceLines(id, normalized.totals.lines);
  return rowToInvoice(data as InvoiceRow, lines);
}

export async function updateAdminInvoiceMeta(
  id: string,
  patch: {
    notes?: string;
    internalNotes?: string;
    paymentMethod?: AdminInvoicePaymentMethod | null;
    paymentReference?: string;
    dueDate?: string | null;
  },
): Promise<AdminInvoice> {
  const existing = await getAdminInvoiceById(id);
  if (!existing) throw new Error('Document not found');
  if (existing.status === 'void') throw new Error('Void documents cannot be edited');
  if (existing.status === 'draft') throw new Error('Use full update for drafts');

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('admin_invoices')
    .update({
      notes: patch.notes !== undefined ? String(patch.notes).trim() : existing.notes,
      internal_notes:
        patch.internalNotes !== undefined ? String(patch.internalNotes).trim() : existing.internalNotes,
      payment_method:
        patch.paymentMethod !== undefined ? patch.paymentMethod : existing.paymentMethod,
      payment_reference:
        patch.paymentReference !== undefined
          ? String(patch.paymentReference).trim()
          : existing.paymentReference,
      due_date: patch.dueDate !== undefined ? patch.dueDate : existing.dueDate,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(`Failed to update invoice: ${error.message}`);
  return rowToInvoice(data as InvoiceRow, existing.lines);
}

export async function deleteAdminInvoice(id: string): Promise<void> {
  const existing = await getAdminInvoiceById(id);
  if (!existing) throw new Error('Document not found');
  if (existing.status !== 'draft') throw new Error('Only draft documents can be deleted');

  const supabase = createAdminClient();
  const { error } = await supabase.from('admin_invoices').delete().eq('id', id);
  if (error) throw new Error(`Failed to delete invoice: ${error.message}`);
}

async function allocateDocumentNumber(documentType: AdminInvoiceDocumentType): Promise<string> {
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc('next_admin_document_number', {
    p_type: documentType,
  });
  if (error) throw new Error(`Failed to allocate document number: ${error.message}`);
  const number = String(data ?? '').trim();
  if (!number) throw new Error('Document number allocator returned empty value');
  return number;
}

export async function issueAdminInvoice(id: string): Promise<AdminInvoice> {
  const existing = await getAdminInvoiceById(id);
  if (!existing) throw new Error('Document not found');
  if (existing.status !== 'draft') throw new Error('Only drafts can be issued');
  if (existing.lines.length === 0) throw new Error('Cannot issue a document with no lines');

  const documentNumber =
    existing.documentNumber ?? (await allocateDocumentNumber(existing.documentType));
  const nextStatus: AdminInvoiceStatus =
    existing.documentType === 'receipt' ? 'paid' : 'issued';

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('admin_invoices')
    .update({
      document_number: documentNumber,
      status: nextStatus,
      issue_date: existing.issueDate ?? todayIsoDate(),
      paid_at: nextStatus === 'paid' ? new Date().toISOString() : existing.paidAt?.toISOString() ?? null,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(`Failed to issue document: ${error.message}`);
  return rowToInvoice(data as InvoiceRow, existing.lines);
}

export async function markAdminInvoicePaid(
  id: string,
  opts?: {
    createReceipt?: boolean;
    paymentMethod?: AdminInvoicePaymentMethod | null;
    paymentReference?: string;
    createdBy?: string | null;
  },
): Promise<{ invoice: AdminInvoice; receipt: AdminInvoice | null }> {
  const existing = await getAdminInvoiceById(id);
  if (!existing) throw new Error('Document not found');
  if (existing.documentType !== 'invoice') throw new Error('Only invoices can be marked paid');
  if (existing.status !== 'issued' && existing.status !== 'draft') {
    throw new Error('Only draft or issued invoices can be marked paid');
  }
  if (existing.status === 'draft') {
    await issueAdminInvoice(id);
  }

  const fresh = (await getAdminInvoiceById(id))!;
  const paymentMethod =
    opts?.paymentMethod !== undefined ? opts.paymentMethod : fresh.paymentMethod;
  if (paymentMethod && !isAdminInvoicePaymentMethod(paymentMethod)) {
    throw new Error('Invalid payment method');
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('admin_invoices')
    .update({
      status: 'paid',
      paid_at: new Date().toISOString(),
      payment_method: paymentMethod,
      payment_reference:
        opts?.paymentReference !== undefined
          ? String(opts.paymentReference).trim()
          : fresh.paymentReference,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(`Failed to mark invoice paid: ${error.message}`);
  const invoice = rowToInvoice(data as InvoiceRow, fresh.lines);

  let receipt: AdminInvoice | null = null;
  if (opts?.createReceipt) {
    receipt = await createReceiptFromInvoice(invoice, opts.createdBy ?? null);
  }
  return { invoice, receipt };
}

async function createReceiptFromInvoice(
  invoice: AdminInvoice,
  createdBy: string | null,
): Promise<AdminInvoice> {
  const supabase = createAdminClient();
  const id = `ainv-${crypto.randomUUID()}`;
  const documentNumber = await allocateDocumentNumber('receipt');

  const { data, error } = await supabase
    .from('admin_invoices')
    .insert({
      id,
      document_type: 'receipt',
      document_number: documentNumber,
      status: 'paid',
      customer_id: invoice.customerId,
      customer_name: invoice.customerName,
      customer_email: invoice.customerEmail,
      customer_phone: invoice.customerPhone,
      customer_address: invoice.customerAddress,
      subtotal_amount: invoice.subtotalAmount,
      discount_amount: invoice.discountAmount,
      tax_amount: invoice.taxAmount,
      total_amount: invoice.totalAmount,
      currency: 'UGX',
      issue_date: todayIsoDate(),
      due_date: null,
      paid_at: new Date().toISOString(),
      payment_method: invoice.paymentMethod,
      payment_reference: invoice.paymentReference,
      notes: invoice.notes,
      internal_notes: `Generated from ${invoice.documentNumber ?? invoice.id}`,
      linked_invoice_id: invoice.id,
      created_by: createdBy,
      metadata: { sourceInvoiceId: invoice.id },
    })
    .select('*')
    .single();

  if (error) throw new Error(`Failed to create receipt: ${error.message}`);

  const lines = await replaceLines(
    id,
    invoice.lines.map((line, index) => ({
      description: line.description,
      productId: line.productId,
      sku: line.sku,
      quantity: line.quantity,
      unitAmount: line.unitAmount,
      lineDiscountAmount: line.lineDiscountAmount,
      lineTotalAmount: line.lineTotalAmount,
      sortOrder: index,
    })),
  );

  return rowToInvoice(data as InvoiceRow, lines);
}

export async function voidAdminInvoice(id: string): Promise<AdminInvoice> {
  const existing = await getAdminInvoiceById(id);
  if (!existing) throw new Error('Document not found');
  if (existing.status === 'void') return existing;
  if (existing.status === 'draft') throw new Error('Delete drafts instead of voiding them');

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('admin_invoices')
    .update({ status: 'void' })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(`Failed to void document: ${error.message}`);
  return rowToInvoice(data as InvoiceRow, existing.lines);
}

export async function markAdminInvoiceEmailed(
  id: string,
  emailTo: string,
): Promise<AdminInvoice> {
  const existing = await getAdminInvoiceById(id);
  if (!existing) throw new Error('Document not found');
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('admin_invoices')
    .update({
      emailed_at: new Date().toISOString(),
      email_to: emailTo.trim(),
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(`Failed to record email send: ${error.message}`);
  return rowToInvoice(data as InvoiceRow, existing.lines);
}

export function assertStatus(value: string): asserts value is AdminInvoiceStatus {
  if (!isAdminInvoiceStatus(value)) throw new Error('Invalid status');
}
