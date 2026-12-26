import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { BannedList } from '@/features/feed/banned-list';

// #151 FED-DSH-1: «المستخدمون الموقوفون». No Figma frame (moderation.md §5.5): the occasions list pattern. Behind `feed`.
export default async function BannedPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('feed', locale);
  return <BannedList />;
}
