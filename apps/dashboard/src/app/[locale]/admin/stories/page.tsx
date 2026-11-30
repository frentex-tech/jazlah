import { setRequestLocale } from 'next-intl/server';
import { StoriesReview } from '@/features/stories/stories-review';

// «مراجعة القصص» (352-34228) on GET /v1/admin/stories.
export default async function StoriesPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <StoriesReview />;
}
