import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { Reports } from '@/features/finance/admin-finance';

// FIN-DSH-1: «التقارير المالية» (76 Finance/Reports and its states). Hidden while the `finance` flag is off; the API checks the permission either way.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('finance', locale);
  return <Reports />;
}
