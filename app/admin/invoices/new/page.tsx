'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

import { InvoiceComposer, emptyComposerDoc } from '@/components/admin/invoice-composer';
import { AdminPage } from '@/components/admin/ui';

function NewInvoiceInner() {
  const params = useSearchParams();
  const type = params.get('type') === 'receipt' ? 'receipt' : 'invoice';
  return <InvoiceComposer mode="create" initial={emptyComposerDoc(type)} />;
}

export default function NewAdminInvoicePage() {
  return (
    <AdminPage>
      <Suspense fallback={<div className="py-20 text-center text-sm text-muted-foreground">Loading…</div>}>
        <NewInvoiceInner />
      </Suspense>
    </AdminPage>
  );
}
