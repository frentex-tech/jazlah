import { setRequestLocale } from 'next-intl/server';
import { FeedSettingsPage } from '@/features/feed/feed-settings';

// #151 FED-DSH-1: the «سوق الأعلاف» settings tab. No Figma frame (feed.md §6): the occasions settings pattern. Open
// whatever the `feed` flag (feed.md §1).
export default async function FeedSettingsRoute({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <FeedSettingsPage />;
}
