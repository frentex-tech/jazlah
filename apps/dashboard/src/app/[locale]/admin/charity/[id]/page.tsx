import { setRequestLocale } from 'next-intl/server';
import { SacrificeDetail } from '@/features/charity/sacrifice-detail';
import { requireFeature } from '@/features/flags/backend';

// A Sahm Al-Khair batch (#180): its contributions and proof. Hidden while the `charity` flag is off.
export default async function SacrificePage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireFeature('charity', locale);
  return <SacrificeDetail id={id} />;
}
