import { setRequestLocale } from 'next-intl/server';
import { ProofForm } from '@/features/charity/proof-form';
import { requireFeature } from '@/features/flags/backend';

// «رفع توثيق الدفعة» (#180, 352:35085). Hidden while the `charity` flag is off.
export default async function ProofPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireFeature('charity', locale);
  return <ProofForm id={id} />;
}
