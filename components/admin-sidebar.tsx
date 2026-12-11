'use client';

import { useEffect, useTransition } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Package,
  ShoppingCart,
  Users,
  Tag,
  Truck,
  Home,
  Wallet,
  BarChart3,
  X,
  LogOut,
  Banknote,
  MessageSquare,
  Smartphone,
  Store,
  Receipt,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import { unregisterAdminPushToken } from '@/components/admin/admin-push-alerts';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { href: '/admin', label: 'Dashboard', icon: Home },
      { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Commerce',
    items: [
      { href: '/admin/products', label: 'Products', icon: Package },
      { href: '/admin/pricing', label: 'Service pricing', icon: Banknote },
      { href: '/admin/orders', label: 'Orders', icon: ShoppingCart },
      { href: '/admin/invoices', label: 'Invoices', icon: Receipt },
      { href: '/admin/promotions', label: 'Promotions', icon: Tag },
    ],
  },
  {
    label: 'Network',
    items: [
      { href: '/admin/clients', label: 'Clients', icon: Users },
      { href: '/admin/messages', label: 'Messages', icon: MessageSquare },
      { href: '/admin/vendors', label: 'Vendors & providers', icon: Truck },
      { href: '/admin/uploads', label: 'App uploads', icon: Smartphone },
      { href: '/admin/payments', label: 'Payments', icon: Wallet },
    ],
  },
] as const;

type AdminSidebarProps = {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
};

function isNavActive(pathname: string, href: string): boolean {
  if (href === '/admin') return pathname === '/admin' || pathname === '/admin/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

function AdminNavLink({
  href,
  label,
  icon: Icon,
  isActive,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: (typeof NAV_GROUPS)[number]['items'][number]['icon'];
  isActive: boolean;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Link
      href={href}
      prefetch
      onClick={(event) => {
        onNavigate?.();
        // Keep sidebar chrome painted while the segment transitions.
        if (
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0
        ) {
          return;
        }
        event.preventDefault();
        startTransition(() => {
          router.push(href);
        });
      }}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'group flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-all duration-200',
        isActive || isPending
          ? 'bg-primary/10 text-primary shadow-[var(--admin-shadow-sm)]'
          : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground',
      )}
    >
      <Icon
        className={cn(
          'h-4 w-4 shrink-0 transition-colors',
          isActive || isPending ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',
        )}
        aria-hidden
      />
      <span className="truncate">{label}</span>
      {isPending ? (
        <span className="ml-auto h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-primary" aria-hidden />
      ) : null}
    </Link>
  );
}

export function AdminSidebar({ mobileOpen = false, onMobileClose }: AdminSidebarProps) {
  const pathname = usePathname();
  const supabase = createClient();

  useEffect(() => {
    onMobileClose?.();
  }, [pathname, onMobileClose]);

  const handleLogout = async () => {
    onMobileClose?.();
    await unregisterAdminPushToken();
    await supabase.auth.signOut();
    window.location.href = '/';
  };

  return (
    <>
      {mobileOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-[1px] transition-opacity md:hidden"
          aria-label="Close menu"
          onClick={onMobileClose}
        />
      ) : null}

      <aside
        className={cn(
          'no-print relative z-50 flex h-screen w-[15.5rem] shrink-0 flex-col border-r border-sidebar-border/80 bg-sidebar text-sidebar-foreground shadow-[var(--admin-shadow-sm)]',
          'transition-transform duration-200 ease-out md:translate-x-0 md:shadow-none',
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
          'fixed inset-y-0 left-0 md:static',
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-sidebar-border/80 px-4 py-4">
          <Link href="/admin" className="flex min-w-0 items-center gap-2.5" onClick={onMobileClose}>
            <Image src="/icon0.svg" alt="" width={28} height={28} className="h-7 w-7 shrink-0 object-contain" />
            <span className="min-w-0">
              <span className="block truncate text-[14px] font-semibold tracking-tight text-[var(--admin-navy)]">
                MyGarage
              </span>
              <span className="block text-[11px] font-medium text-muted-foreground">Operations</span>
            </span>
          </Link>
          <button
            type="button"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sidebar-foreground transition-colors hover:bg-muted md:hidden"
            aria-label="Close menu"
            onClick={onMobileClose}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav id="admin-dashboard-nav" className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 px-2.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                {group.label}
              </p>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const isActive = isNavActive(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <AdminNavLink
                        href={item.href}
                        label={item.label}
                        icon={item.icon}
                        isActive={isActive}
                        onNavigate={onMobileClose}
                      />
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 space-y-0.5 border-t border-sidebar-border/80 p-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            onClick={onMobileClose}
          >
            <Store className="h-4 w-4" aria-hidden />
            Back to store
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-muted-foreground transition-colors hover:bg-[color-mix(in_oklch,var(--admin-coral)_12%,transparent)] hover:text-[var(--admin-coral)]"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
