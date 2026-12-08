import { NextResponse } from 'next/server';

import { userHasAdminAccess } from '@/lib/auth-admin';
import { createClient } from '@/lib/supabase/server';
import type {
  AdminInvoicePaymentMethod,
  AdminInvoiceUpsertInput,
} from '@/lib/invoices/types';
import {
  isAdminInvoiceDocumentType,
  isAdminInvoicePaymentMethod,
} from '@/lib/invoices/types';

export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !userHasAdminAccess(user)) return null;
  return user;
}

export function invoiceErrorResponse(error: unknown, fallback: string) {
  const message = error instanceof Error && error.message ? error.message : fallback;
  const missingTable = /admin_invoices|admin_invoice_line_items|admin_document_sequences|schema cache|does not exist/i.test(
    message,
  );
  if (missingTable) {
    return NextResponse.json(
      { error: 'Apply migration 061_admin_invoices.sql in Supabase, then try again.' },
      { status: 503 },
    );
  }
  console.error(fallback, message);

  const clientErrors = [
    'required',
    'cannot',
    'only ',
    'invalid',
    'not found',
    'must be',
    'exceed',
  ];
  if (clientErrors.some((token) => message.toLowerCase().includes(token))) {
    return NextResponse.json({ error: message }, { status: 400 });
  }
  return NextResponse.json({ error: fallback }, { status: 500 });
}

export function parseUpsertBody(body: unknown): AdminInvoiceUpsertInput {
  const raw = (body ?? {}) as Record<string, unknown>;
  const documentType = String(raw.documentType ?? 'invoice');
  if (!isAdminInvoiceDocumentType(documentType)) {
    throw new Error('Invalid document type');
  }

  const linesRaw = Array.isArray(raw.lines) ? raw.lines : [];
  const lines = linesRaw.map((line) => {
    const row = (line ?? {}) as Record<string, unknown>;
    return {
      id: typeof row.id === 'string' ? row.id : undefined,
      productId: row.productId == null ? null : String(row.productId),
      description: String(row.description ?? ''),
      sku: row.sku == null ? null : String(row.sku),
      quantity: Number(row.quantity),
      unitAmount: Number(row.unitAmount),
      lineDiscountAmount: Number(row.lineDiscountAmount ?? 0),
    };
  });

  const paymentMethodRaw =
    raw.paymentMethod == null || raw.paymentMethod === ''
      ? null
      : String(raw.paymentMethod);
  let paymentMethod: AdminInvoicePaymentMethod | null = null;
  if (paymentMethodRaw) {
    if (!isAdminInvoicePaymentMethod(paymentMethodRaw)) {
      throw new Error('Invalid payment method');
    }
    paymentMethod = paymentMethodRaw;
  }

  return {
    documentType,
    customerId: raw.customerId == null || raw.customerId === '' ? null : String(raw.customerId),
    customerName: String(raw.customerName ?? ''),
    customerEmail: String(raw.customerEmail ?? ''),
    customerPhone: String(raw.customerPhone ?? ''),
    customerAddress: String(raw.customerAddress ?? ''),
    discountAmount: Number(raw.discountAmount ?? 0),
    taxAmount: Number(raw.taxAmount ?? 0),
    issueDate: raw.issueDate == null || raw.issueDate === '' ? null : String(raw.issueDate),
    dueDate: raw.dueDate == null || raw.dueDate === '' ? null : String(raw.dueDate),
    paymentMethod,
    paymentReference: String(raw.paymentReference ?? ''),
    notes: String(raw.notes ?? ''),
    internalNotes: String(raw.internalNotes ?? ''),
    lines,
  };
}
