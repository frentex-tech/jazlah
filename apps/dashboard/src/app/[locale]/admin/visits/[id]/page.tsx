import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { VisitDetail } from '@/features/admin-visits/visit-detail';

// A farm-visit booking (#168 part B), read only (visits.md §11). Not found while the `visits` flag is off.
export default async function VisitPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireFeature('visits', locale);
  return <VisitDetail id={id} />;
}
