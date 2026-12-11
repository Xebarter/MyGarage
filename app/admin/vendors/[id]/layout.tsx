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
    <div className="mx-auto w-full max-w-[1400px] space-y-4 px-3 py-4 sm:space-y-5 sm:px-5 md:space-y-6 md:px-8 md:py-8">
      <VendorWorkspaceNav vendorId={id} />
      {children}
    </div>
  );
}
