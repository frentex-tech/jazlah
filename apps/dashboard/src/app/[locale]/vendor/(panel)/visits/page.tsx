import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { VisitsCalendar } from '@/features/visits/visits-calendar';

// «جدول الزيارات» (131:78708, #168): the week's visits. Hidden while `features.visits` is off.
export default async function Visits({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('visits', locale);
  return <VisitsCalendar />;
}
