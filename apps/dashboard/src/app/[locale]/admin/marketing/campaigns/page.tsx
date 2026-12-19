import { setRequestLocale } from 'next-intl/server';
import { CampaignsList } from '@/features/campaigns/campaigns-list';
import { requireFeature } from '@/features/flags/backend';

// NOT-DSH-1: the push campaigns (#106). Hidden while the `campaigns` flag is off.
export default async function Campaigns({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('campaigns', locale);
  return <CampaignsList />;
}
