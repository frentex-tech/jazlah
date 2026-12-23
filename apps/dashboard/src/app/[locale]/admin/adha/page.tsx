import { setRequestLocale } from 'next-intl/server';
import { AdhaSeason } from '@/features/adha/adha-season';
import { requireFeature } from '@/features/flags/backend';

// «إعدادات الأضحى» (ADH-DSH-1, Figma d4 «Adha/Settings»). Not found while the `adha` flag is off.
export default async function AdhaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('adha', locale);
  return <AdhaSeason />;
}
