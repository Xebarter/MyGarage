import { NextRequest, NextResponse } from 'next/server';

import { listProducts } from '@/lib/supabase/products-repo';
import { invoiceErrorResponse, requireAdmin } from '../shared';

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: 'Admin required' }, { status: 403 });

    const q = String(new URL(req.url).searchParams.get('q') ?? '')
      .trim()
      .toLowerCase();
    const products = await listProducts();
    const matched = products
      .filter((p) => {
        if (!q) return true;
        const hay = [p.name, p.sku, p.brand, p.category, p.subcategory ?? '']
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 30)
      .map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku || null,
        price: p.price,
        brand: p.brand || null,
        category: p.category || null,
      }));

    return NextResponse.json({ items: matched });
  } catch (error) {
    return invoiceErrorResponse(error, 'Failed to search products');
  }
}
