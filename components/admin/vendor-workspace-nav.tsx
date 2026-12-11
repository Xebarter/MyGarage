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
      className="-mx-1 flex min-w-max gap-1 overflow-x-auto rounded-2xl border border-border/70 bg-muted/40 p-1 shadow-[var(--admin-shadow-sm)] [scrollbar-width:thin]"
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
              'min-h-9 shrink-0 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200 touch-manipulation',
              isActive
                ? 'bg-card text-[var(--admin-navy)] shadow-[var(--admin-shadow-sm)]'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}