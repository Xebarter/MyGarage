import { VendorWorkspaceNav } from '@/components/admin/vendor-workspace-nav';

export default async function VendorWorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-6 px-4 py-6 md:px-8 md:py-8">
      <VendorWorkspaceNav vendorId={id} />
      {children}
    </div>
  );
}