import { NextRequest, NextResponse } from 'next/server';

import {
  deleteAdminInvoice,
  getAdminInvoiceById,
  serializeAdminInvoice,
  updateAdminInvoice,
  updateAdminInvoiceMeta,
} from '@/lib/supabase/admin-invoices-repo';
import {
  isAdminInvoicePaymentMethod,
  type AdminInvoicePaymentMethod,
} from '@/lib/invoices/types';
import { invoiceErrorResponse, parseUpsertBody, requireAdmin } from '../shared';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: 'Admin required' }, { status: 403 });

    const { id } = await ctx.params;
    const doc = await getAdminInvoiceById(id);
    if (!doc) return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    return NextResponse.json({ item: serializeAdminInvoice(doc) });
  } catch (error) {
    return invoiceErrorResponse(error, 'Failed to load invoice');
  }
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: 'Admin required' }, { status: 403 });

    const { id } = await ctx.params;
    const existing = await getAdminInvoiceById(id);
    if (!existing) return NextResponse.json({ error: 'Document not found' }, { status: 404 });

    const body = await req.json().catch(() => ({}));

    if (existing.status === 'draft') {
      const input = parseUpsertBody({ ...body, documentType: existing.documentType });
      const doc = await updateAdminInvoice(id, input);
      return NextResponse.json({ item: serializeAdminInvoice(doc) });
    }

    const raw = body as Record<string, unknown>;
    let paymentMethodPatch: AdminInvoicePaymentMethod | null | undefined = undefined;
    if (raw.paymentMethod !== undefined) {
      if (raw.paymentMethod == null || raw.paymentMethod === '') {
        paymentMethodPatch = null;
      } else {
        const value = String(raw.paymentMethod);
        if (!isAdminInvoicePaymentMethod(value)) {
          throw new Error('Invalid payment method');
        }
        paymentMethodPatch = value;
      }
    }

    const doc = await updateAdminInvoiceMeta(id, {
      notes: raw.notes !== undefined ? String(raw.notes) : undefined,
      internalNotes: raw.internalNotes !== undefined ? String(raw.internalNotes) : undefined,
      paymentMethod: paymentMethodPatch,
      paymentReference:
        raw.paymentReference !== undefined ? String(raw.paymentReference) : undefined,
      dueDate:
        raw.dueDate === undefined
          ? undefined
          : raw.dueDate == null || raw.dueDate === ''
            ? null
            : String(raw.dueDate),
    });
    return NextResponse.json({ item: serializeAdminInvoice(doc) });
  } catch (error) {
    return invoiceErrorResponse(error, 'Failed to update invoice');
  }
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: 'Admin required' }, { status: 403 });

    const { id } = await ctx.params;
    await deleteAdminInvoice(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return invoiceErrorResponse(error, 'Failed to delete invoice');
  }
}
