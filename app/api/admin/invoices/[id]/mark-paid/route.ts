import { NextRequest, NextResponse } from 'next/server';

import {
  markAdminInvoicePaid,
  serializeAdminInvoice,
} from '@/lib/supabase/admin-invoices-repo';
import {
  isAdminInvoicePaymentMethod,
  type AdminInvoicePaymentMethod,
} from '@/lib/invoices/types';
import { invoiceErrorResponse, requireAdmin } from '../../shared';

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, ctx: Ctx) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: 'Admin required' }, { status: 403 });

    const { id } = await ctx.params;
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    let paymentMethod: AdminInvoicePaymentMethod | null = null;
    if (body.paymentMethod != null && body.paymentMethod !== '') {
      const value = String(body.paymentMethod);
      if (!isAdminInvoicePaymentMethod(value)) {
        throw new Error('Invalid payment method');
      }
      paymentMethod = value;
    }

    const result = await markAdminInvoicePaid(id, {
      createReceipt: Boolean(body.createReceipt),
      paymentMethod,
      paymentReference:
        body.paymentReference !== undefined ? String(body.paymentReference) : undefined,
      createdBy: admin.id,
    });

    return NextResponse.json({
      item: serializeAdminInvoice(result.invoice),
      receipt: result.receipt ? serializeAdminInvoice(result.receipt) : null,
    });
  } catch (error) {
    return invoiceErrorResponse(error, 'Failed to mark invoice paid');
  }
}
