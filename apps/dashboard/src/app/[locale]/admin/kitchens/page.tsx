import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { KitchensList } from '@/features/kitchens/kitchens-list';

// KIT-DSH-1: «المطابخ» (131:77292 and its states). Hidden while the `kitchens` flag is off; staff area `kitchens`.
export default async function KitchensPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('kitchens', locale);
  return <KitchensList />;
}
