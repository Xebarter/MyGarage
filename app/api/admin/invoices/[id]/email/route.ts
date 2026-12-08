import { NextRequest, NextResponse } from 'next/server';

import { sendInvoiceEmail } from '@/lib/invoices/send-invoice-email';
import {
  getAdminInvoiceById,
  markAdminInvoiceEmailed,
  serializeAdminInvoice,
} from '@/lib/supabase/admin-invoices-repo';
import { invoiceErrorResponse, requireAdmin } from '../../shared';

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, ctx: Ctx) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: 'Admin required' }, { status: 403 });

    const { id } = await ctx.params;
    const doc = await getAdminInvoiceById(id);
    if (!doc) return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    if (doc.status === 'draft') {
      return NextResponse.json(
        { error: 'Issue the document before emailing it' },
        { status: 400 },
      );
    }

    const body = (await req.json().catch(() => ({}))) as { to?: string };
    const { to } = await sendInvoiceEmail(doc, body.to);
    const updated = await markAdminInvoiceEmailed(id, to);
    return NextResponse.json({ item: serializeAdminInvoice(updated), emailedTo: to });
  } catch (error) {
    return invoiceErrorResponse(error, 'Failed to email document');
  }
}
