import { setRequestLocale } from 'next-intl/server';
import { VisitSettingsPage } from '@/features/admin-visits/visit-settings';

// The «زيارات المزارع» settings tab (#168, visits.md §5.4). Open whatever the `visits` flag, so it can be set up before launch (§1).
export default async function VisitSettingsRoute({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <VisitSettingsPage />;
}
