import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { ReportDetail } from '@/features/feed/report-detail';

// «تفاصيل البلاغ» (#151, 131-48056): the transcript and the decisions. Not found while the `feed` flag is off.
export default async function FeedReportPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireFeature('feed', locale);
  return <ReportDetail id={id} />;
}
