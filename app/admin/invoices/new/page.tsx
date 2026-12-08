'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

import { InvoiceComposer, emptyComposerDoc } from '@/components/admin/invoice-composer';

function NewInvoiceInner() {
  const params = useSearchParams();
  const type = params.get('type') === 'receipt' ? 'receipt' : 'invoice';
  return <InvoiceComposer mode="create" initial={emptyComposerDoc(type)} />;
}

export default function NewAdminInvoicePage() {
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-5 md:px-8 md:py-7">
      <Suspense fallback={<div className="py-20 text-center text-sm text-muted-foreground">Loading…</div>}>
        <NewInvoiceInner />
      </Suspense>
    </div>
  );
}
