import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { RegisterAnimal } from '@/features/visits/register-animal';

// «تسجيل حيوان» (131:79063, #168) for a checked-in booking's customer.
export default async function Animal({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireFeature('visits', locale);
  return <RegisterAnimal bookingId={id} />;
}
