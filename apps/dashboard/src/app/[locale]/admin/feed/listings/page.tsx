import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { ListingsList } from '@/features/feed/listings-list';

// «إشراف الإعلانات» (#151, Feed/Listings). Not found while the `feed` flag is off (moderation.md §2).
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('feed', locale);
  return <ListingsList />;
}
