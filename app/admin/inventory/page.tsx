import Link from 'next/link';
import { AdminEmpty, AdminPage, AdminPageHeader, AdminSection } from '@/components/admin/ui';
import { Button } from '@/components/ui/button';

export default function InventoryPage() {
  return (
    <AdminPage>
      <AdminPageHeader
        title="Inventory"
        description="Use Products for listings."
      />
      <AdminSection>
        <AdminEmpty
          title="Inventory monitoring removed"
          description="No stock alerts yet."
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
