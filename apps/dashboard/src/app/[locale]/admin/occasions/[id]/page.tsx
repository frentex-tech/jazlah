import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { OccasionDetail } from '@/features/occasions/occasion-detail';

// An occasion request: review, quote or reject (#123, Occasions/Pricing). Not found while the `occasions` flag is off.
export default async function OccasionPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireFeature('occasions', locale);
  return <OccasionDetail id={id} />;
}
