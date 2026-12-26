import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { RequestsList } from '@/features/feed/requests-list';

// «طلبات الشراء» (#151; no frame, built from the listings pattern). Not found while the `feed` flag is off (moderation.md §2).
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('feed', locale);
  return <RequestsList />;
}
