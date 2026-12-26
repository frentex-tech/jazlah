import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { ReportsList } from '@/features/feed/reports-list';

// «بلاغات المحادثات» (#151, 131-46679). Not found while the `feed` flag is off.
export default async function FeedReportsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('feed', locale);
  return <ReportsList />;
}
