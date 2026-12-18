import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { LoyaltySettingsPage } from '@/features/loyalty/loyalty-settings';

// «النقاط والمكافآت» (#174, 352:34455 and its states). Hidden while the `loyalty` flag is off.
export default async function LoyaltyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('loyalty', locale);
  return <LoyaltySettingsPage />;
}
