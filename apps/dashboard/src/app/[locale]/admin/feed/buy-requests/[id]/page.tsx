import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { RequestDetail } from '@/features/feed/request-detail';

// A buy request for the moderator: remove, restore, ban the owner (#151). Not found while the `feed` flag is off (moderation.md §2).
export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireFeature('feed', locale);
  return <RequestDetail id={id} />;
}
