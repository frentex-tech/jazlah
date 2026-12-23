import { StarRating } from '@jazlah/ui';
import { formatNumber } from '@jazlah/ui/format';
import { reviewsCopy } from '@/content/reviews';
import type { Locale } from '@/site';

/** The average of real ratings, or nothing: the API sends no count while ratings are off. */
export function Rating({ lang, avg, count }: { lang: Locale; avg?: number | null; count?: number | null }) {
  if (!count || avg == null) return null;
  return (
    <span className="inline-flex items-center gap-s6 text-web-sm">
      <StarRating value={avg} size="sm" label={reviewsCopy[lang].summaryLabel(avg.toFixed(1), count)} />
      <span aria-hidden className="font-semibold text-ink">{avg.toFixed(1)}</span>
      <span aria-hidden className="text-ink-2">({formatNumber(count)})</span>
    </span>
  );
}
