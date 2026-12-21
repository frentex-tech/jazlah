import { setRequestLocale } from 'next-intl/server';
import { ShipmentsList } from '@/features/delivery/shipments-list';

// DLV-DSH-1: the shipments (135:54788). The API checks the `delivery` permission.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ShipmentsList />;
}
