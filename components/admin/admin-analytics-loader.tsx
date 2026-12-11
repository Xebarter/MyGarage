'use client';

import dynamic from 'next/dynamic';

import { AdminPageSkeleton } from '@/components/admin/ui';

const AdminAnalyticsClient = dynamic(
  () =>
    import('@/components/admin/admin-analytics-client').then((mod) => mod.AdminAnalyticsClient),
  {
    loading: () => <AdminPageSkeleton />,
    ssr: false,
  },
);

export function AdminAnalyticsLoader() {
  return <AdminAnalyticsClient />;
}
