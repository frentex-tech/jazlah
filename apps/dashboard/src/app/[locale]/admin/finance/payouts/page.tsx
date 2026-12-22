import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { Payouts } from '@/features/finance/admin-finance';
import { FinanceSettingsCard } from '@/features/finance/finance-settings-card';

// FIN-DSH-1: «الدفعات» (76 Finance/Payouts and its states). Hidden while the `finance` flag is off; the API checks the permission either way.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('finance', locale);
  return (
    <>
      <FinanceSettingsCard />
      <Payouts />
    </>
  );
}
