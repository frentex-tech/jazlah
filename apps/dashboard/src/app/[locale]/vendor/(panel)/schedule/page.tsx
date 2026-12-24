import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageHeader } from '@/components/shell/page-header';
import { VendorSchedule } from '@/features/vendor-schedule/vendor-schedule';

// «المواعيد» (#859): no Figma frame, built from the DS as the operations page.
export default async function Schedule({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  const t = await getTranslations('schedule');
  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} />
      <VendorSchedule />
    </>
  );
}
