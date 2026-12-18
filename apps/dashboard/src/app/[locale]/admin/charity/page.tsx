import { setRequestLocale } from 'next-intl/server';
import { CharityList } from '@/features/charity/charity-list';
import { requireFeature } from '@/features/flags/backend';

// «دفعات سهم الخير» (#180, 352:34760 and its states). Hidden while the `charity` flag is off.
export default async function CharityPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('charity', locale);
  return <CharityList />;
}
