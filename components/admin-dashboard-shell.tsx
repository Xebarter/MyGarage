'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { Menu } from 'lucide-react';
import { AdminSidebar } from '@/components/admin-sidebar';
import { AdminPushAlerts } from '@/components/admin/admin-push-alerts';
import { Toaster } from '@/components/ui/sonner';
import { cn } from '@/lib/utils';

const ADMIN_PREFETCH_ROUTES = [
  '/admin',
  '/admin/analytics',
  '/admin/products',
  '/admin/pricing',
  '/admin/orders',
  '/admin/invoices',
  '/admin/promotions',
  '/admin/clients',
  '/admin/messages',
  '/admin/vendors',
  '/admin/uploads',
  '/admin/payments',
] as const;

const adminFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-admin',
  display: 'swap',
});

export function AdminDashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const closeMobile = useCallback(() => setMobileNavOpen(false), []);

  useEffect(() => {
    // Warm RSC/JS for sidebar destinations so tab switches feel immediate.
    for (const href of ADMIN_PREFETCH_ROUTES) {
      router.prefetch(href);
    }
  }, [router]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const mq = window.matchMedia('(min-width: 768px)');
    if (mq.matches) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileNavOpen]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = () => {
      if (mq.matches) setMobileNavOpen(false);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileNavOpen, closeMobile]);

  return (
    <div
      data-admin-theme
      className={cn(
        adminFont.variable,
        'flex h-screen overflow-hidden bg-background text-foreground print:block print:h-auto print:overflow-visible print:bg-white',
      )}
    >
      <header className="no-print fixed top-0 left-0 right-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border/70 bg-card/90 px-4 shadow-[var(--admin-shadow-sm)] backdrop-blur supports-[backdrop-filter]:bg-card/85 md:hidden">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted"
          aria-expanded={mobileNavOpen}
          aria-controls="admin-dashboard-nav"
          aria-label="Open admin menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link href="/admin" className="flex min-w-0 items-center gap-2 font-semibold tracking-tight text-foreground">
          <span className="truncate text-[15px]">MyGarage</span>
          <span className="rounded-lg bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
            Ops
          </span>
        </Link>
      </header>

      <AdminSidebar mobileOpen={mobileNavOpen} onMobileClose={closeMobile} />

      <main
        data-page-scroll
        className="min-h-0 flex-1 overflow-y-auto pt-14 md:pt-0 print:h-auto print:overflow-visible print:pt-0"
      >
        {children}
        <div className="no-print">
          <AdminPushAlerts />
          <Toaster position="top-center" richColors closeButton />
        </div>
      </main>
    </div>
  );
}
