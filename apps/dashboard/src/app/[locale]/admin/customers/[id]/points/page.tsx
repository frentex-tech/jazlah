import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { z } from 'zod';
import { requireFeature } from '@/features/flags/backend';
import { CustomerPoints } from '@/features/points/customer-points';

// QA U-13: a customer's points (no Figma frame, as the wallet page). Hidden while the `loyalty` flag is off.
export default async function PointsPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  if (!z.uuid().safeParse(id).success) notFound();
  await requireFeature('loyalty', locale);
  return <CustomerPoints customerId={id} />;
}
