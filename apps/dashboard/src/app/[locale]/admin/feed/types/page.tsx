import { setRequestLocale } from 'next-intl/server';
import { FeedTypes } from '@/features/feed/feed-types';

// #151 FED-DSH-1: «أنواع الأعلاف». No Figma frame (feed.md §4.7): the catalog categories pattern. Open whatever the
// `feed` flag, so ops can prepare before launch (feed.md §1).
export default async function FeedTypesPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <FeedTypes />;
}
