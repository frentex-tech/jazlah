import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { VisitsList } from '@/features/admin-visits/visits-list';

// «زيارات المزارع» (#168 part B): the bookings, read only. Not found while the `visits` flag is off (visits.md §1).
export default async function VisitsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('visits', locale);
  return <VisitsList />;
}
