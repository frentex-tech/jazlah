import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { OccasionsList } from '@/features/occasions/occasions-list';

// «طلبات المناسبات» (#123, Occasions/List). Not found while the `occasions` flag is off.
export default async function OccasionsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('occasions', locale);
  return <OccasionsList />;
}
