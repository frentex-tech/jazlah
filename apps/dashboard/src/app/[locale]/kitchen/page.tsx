import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageHeader } from '@/components/shell/page-header';
import { StateCard } from '@/components/ui/state-card';
import { serverFlags } from '@/features/flags/backend';
import { KitchenBoard } from '@/features/kitchen-board/kitchen-board';

// «لوحة المطبخ» (131:79506), KIT-DSH-1. The kitchen panel is the board itself, so with the `kitchens` flag off it shows
// the service as not enabled (inside the shell) instead of «not found».
export default async function KitchenOrders({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if ((await serverFlags(locale)).kitchens) return <KitchenBoard />;
  const t = await getTranslations('kitchen');
  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} />
      <StateCard kind="soon" title={t('disabled.title')} body={t('disabled.body')} />
    </>
  );
}
