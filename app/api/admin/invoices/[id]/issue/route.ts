import { NextRequest, NextResponse } from 'next/server';

import { issueAdminInvoice, serializeAdminInvoice } from '@/lib/supabase/admin-invoices-repo';
import { invoiceErrorResponse, requireAdmin } from '../../shared';

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_req: NextRequest, ctx: Ctx) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: 'Admin required' }, { status: 403 });

    const { id } = await ctx.params;
    const doc = await issueAdminInvoice(id);
    return NextResponse.json({ item: serializeAdminInvoice(doc) });
  } catch (error) {
    return invoiceErrorResponse(error, 'Failed to issue document');
  }
}
