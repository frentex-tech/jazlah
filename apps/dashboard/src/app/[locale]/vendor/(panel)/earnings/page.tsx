import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { VendorEarnings } from '@/features/finance/vendor-earnings';

// FIN-DSH-1: «الأرباح» (73 Vendor/Earnings and its states), owner only. Hidden while the `finance` flag is off; the API checks the permission either way.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('finance', locale);
  return <VendorEarnings />;
}
