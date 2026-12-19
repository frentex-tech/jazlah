import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { VendorPayouts } from '@/features/finance/vendor-earnings';

// FIN-DSH-1: «الدفعات» (73 Vendor/Payouts and its states), owner only. Hidden while the `finance` flag is off; the API checks the permission either way.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('finance', locale);
  return <VendorPayouts />;
}
