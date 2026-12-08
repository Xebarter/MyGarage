import Link from 'next/link';
import { AdminEmpty, AdminPage, AdminPageHeader, AdminSection } from '@/components/admin/ui';
import { Button } from '@/components/ui/button';

export default function InventoryPage() {
  return (
    <AdminPage>
      <AdminPageHeader
        title="Inventory"
        description="Stock monitoring is not part of this console."
      />
      <AdminSection>
        <AdminEmpty
          title="Inventory monitoring removed"
          description="Use Products to manage listings and pricing. No stock alerts or stock-based availability checks are active."
          action={
            <Button asChild size="sm">
              <Link href="/admin/products">Open products</Link>
            </Button>
          }
        />
      </AdminSection>
    </AdminPage>
  );
}
