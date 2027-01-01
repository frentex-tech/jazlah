import { setRequestLocale } from 'next-intl/server';
import { CampaignPage } from '@/features/campaigns/campaign-form';
import { requireFeature } from '@/features/flags/backend';

// NOT-DSH-1: one campaign: a draft opens in the composer, a sent or scheduled one shows its counts.
export default async function Campaign({ params, searchParams }: { params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ at?: string | string[] }> }) {
  const { locale, id } = await params;
  // A new campaign's chosen send time, carried over its first save (#1131): a Riyadh wall time `YYYY-MM-DDTHH:mm` only.
  const at = (await searchParams).at;
  setRequestLocale(locale);
  await requireFeature('campaigns', locale);
  return <CampaignPage id={id} at={typeof at === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(at) ? at : undefined} />;
}
