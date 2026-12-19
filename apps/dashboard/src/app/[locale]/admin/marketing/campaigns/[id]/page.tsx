import { setRequestLocale } from 'next-intl/server';
import { CampaignPage } from '@/features/campaigns/campaign-form';
import { requireFeature } from '@/features/flags/backend';

// NOT-DSH-1: one campaign: a draft opens in the composer, a sent or scheduled one shows its counts.
export default async function Campaign({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireFeature('campaigns', locale);
  return <CampaignPage id={id} />;
}
