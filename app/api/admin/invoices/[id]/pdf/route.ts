import { NextRequest, NextResponse } from 'next/server';

import { buildInvoicePdf } from '@/lib/invoices/build-invoice-pdf';
import { getAdminInvoiceById } from '@/lib/supabase/admin-invoices-repo';
import { invoiceErrorResponse, requireAdmin } from '../../shared';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: 'Admin required' }, { status: 403 });

    const { id } = await ctx.params;
    const doc = await getAdminInvoiceById(id);
    if (!doc) return NextResponse.json({ error: 'Document not found' }, { status: 404 });

    const pdf = await buildInvoicePdf(doc);
    const filename = `${(doc.documentNumber ?? doc.id).replace(/[^\w.-]+/g, '_')}.pdf`;
    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    return invoiceErrorResponse(error, 'Failed to build PDF');
  }
}
