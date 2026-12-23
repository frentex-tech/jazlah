import { setRequestLocale } from 'next-intl/server';
import { AdhaBoard } from '@/features/adha/adha-board';
import { requireFeature } from '@/features/flags/backend';

// «لوحة الأيام» (ADH-DSH-1, Figma d5 «Adha/DayBoard»). Not found while the `adha` flag is off.
export default async function AdhaBoardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('adha', locale);
  return <AdhaBoard />;
}
