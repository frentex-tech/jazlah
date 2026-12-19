import { setRequestLocale } from 'next-intl/server';
import { CampaignPage } from '@/features/campaigns/campaign-form';
import { requireFeature } from '@/features/flags/backend';

// NOT-DSH-1: «حملة جديدة» (135:62747 and its states).
export default async function NewCampaign({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('campaigns', locale);
  return <CampaignPage />;
}
