import { NextRequest, NextResponse } from 'next/server';

import {
  createAdminInvoice,
  getAdminInvoiceStats,
  listAdminInvoices,
  serializeAdminInvoice,
} from '@/lib/supabase/admin-invoices-repo';
import {
  isAdminInvoiceDocumentType,
  isAdminInvoiceStatus,
} from '@/lib/invoices/types';
import { invoiceErrorResponse, parseUpsertBody, requireAdmin } from './shared';

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: 'Admin required' }, { status: 403 });

    const { searchParams } = new URL(req.url);
    const typeRaw = String(searchParams.get('type') ?? 'all').trim();
    const statusRaw = String(searchParams.get('status') ?? 'all').trim();
    const documentType =
      typeRaw === 'all' || !typeRaw
        ? 'all'
        : isAdminInvoiceDocumentType(typeRaw)
          ? typeRaw
          : 'all';
    const status =
      statusRaw === 'all' || !statusRaw
        ? 'all'
        : isAdminInvoiceStatus(statusRaw)
          ? statusRaw
          : 'all';
    const search = String(searchParams.get('q') ?? '').trim();
    const from = String(searchParams.get('from') ?? '').trim() || null;
    const to = String(searchParams.get('to') ?? '').trim() || null;
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') || '50', 10) || 50));

    const [result, stats] = await Promise.all([
      listAdminInvoices({
        documentType,
        status,
        search,
        from,
        to,
        limit: pageSize,
        offset: (page - 1) * pageSize,
      }),
      getAdminInvoiceStats(),
    ]);

    return NextResponse.json({
      items: result.items.map(serializeAdminInvoice),
      total: result.total,
      page,
      pageSize,
      stats,
    });
  } catch (error) {
    return invoiceErrorResponse(error, 'Failed to list invoices');
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: 'Admin required' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const input = parseUpsertBody(body);
    const doc = await createAdminInvoice(input, admin.id);
    return NextResponse.json({ item: serializeAdminInvoice(doc) }, { status: 201 });
  } catch (error) {
    return invoiceErrorResponse(error, 'Failed to create invoice');
  }
}
