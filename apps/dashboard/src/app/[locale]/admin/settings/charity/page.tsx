import { setRequestLocale } from 'next-intl/server';
import { CharitySettingsPage } from '@/features/charity/charity-settings';
import { requireFeature } from '@/features/flags/backend';

// The «سهم الخير» settings tab (FR-ADM-13). Hidden while the `charity` flag is off.
export default async function CharitySettingsRoute({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('charity', locale);
  return <CharitySettingsPage />;
}
