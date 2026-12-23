import { setRequestLocale } from 'next-intl/server';
import { OccasionSettingsPage } from '@/features/occasions/occasion-settings';

// The «المناسبات» settings tab (#123, contract §9). Open whatever the `occasions` flag, so it can be set up before launch (§2).
export default async function OccasionSettingsRoute({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <OccasionSettingsPage />;
}
