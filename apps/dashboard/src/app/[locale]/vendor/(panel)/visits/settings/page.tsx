import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { VisitSettingsForm } from '@/features/visits/visit-settings';

// «إعدادات الزيارات» (#168): no Figma frame, the FormSection pattern.
export default async function Settings({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('visits', locale);
  return <VisitSettingsForm />;
}
