import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { SlotsEditor } from '@/features/visits/slots-editor';

// «مواعيد الزيارات» (#168): no Figma frame, the FormSection pattern of «المواعيد».
export default async function Slots({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('visits', locale);
  return <SlotsEditor />;
}
