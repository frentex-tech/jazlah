import { setRequestLocale } from 'next-intl/server';
import { Overview } from '@/features/home/overview';

// «نظرة عامة» (135:46622): ADM-DSH-1 on GET /v1/admin/dashboard/overview.
export default async function AdminOverview({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <Overview panel="admin" />;
}
