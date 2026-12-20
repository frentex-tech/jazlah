import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { RatingsList } from '@/features/ratings/ratings-list';

// RAT-DSH-1: ratings moderation (no Figma frame: the staff-page pattern). Hidden while the `ratings` flag is off; the API
// checks the `ratings` permission either way.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('ratings', locale);
  return <RatingsList />;
}
