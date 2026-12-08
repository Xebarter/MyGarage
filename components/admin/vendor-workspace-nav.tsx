'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const links = [
  { slug: '', label: 'Overview' },
  { slug: 'products', label: 'Products' },
  { slug: 'orders', label: 'Orders' },
  { slug: 'analytics', label: 'Analytics' },
  { slug: 'settings', label: 'Settings' },
];

export function VendorWorkspaceNav({ vendorId }: { vendorId: string }) {
  const pathname = usePathname();

  return (
    <nav
      className="flex min-w-max gap-6 border-b border-border"
      aria-label="Vendor workspace"
    >
      {links.map((link) => {
        const href = `/admin/vendors/${vendorId}${link.slug ? `/${link.slug}` : ''}`;
        const isActive = pathname === href;

        return (
          <Link
            key={href}
            href={href}
            className={cn(
              '-mb-px border-b-2 pb-2.5 text-sm font-medium transition-colors',
              isActive
                ? 'border-foreground text-foreground'
                : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}