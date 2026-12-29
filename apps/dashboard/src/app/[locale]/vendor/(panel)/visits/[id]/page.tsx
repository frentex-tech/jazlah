import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { BookingDetail } from '@/features/visits/booking-detail';

// A visit booking (#168): no Figma frame, the house detail layout.
export default async function Booking({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireFeature('visits', locale);
  return <BookingDetail id={id} />;
}
