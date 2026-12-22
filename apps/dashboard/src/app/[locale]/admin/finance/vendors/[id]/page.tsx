import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { VendorLedger } from '@/features/finance/admin-finance';
import { VendorAdjustmentForm } from '@/features/finance/vendor-adjustment-form';

// FIN-DSH-1: a store's ledger, opened from «الأرصدة». Hidden while the `finance` flag is off; the API checks the permission either way.
export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireFeature('finance', locale);
  return (
    <>
      <VendorAdjustmentForm vendorId={id} locale={locale} />
      <VendorLedger id={id} />
    </>
  );
}
