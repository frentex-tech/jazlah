'use client';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Button, Card, LoadMore, StarRating } from '@jazlah/ui';
import { formatNumber } from '@jazlah/ui/format';
import { CatalogError, NotFoundError, catalog, type ReviewPage } from '@/catalog';
import { reviewsCopy } from '@/content/reviews';
import { useFeature } from '@/features/settings/useFeatures';
import { formatRiyadhDate, loadErrorText } from '@/features/shared/display';
import type { Locale } from '@/site';

function reviewErrorMessage(
  copy: { description: string; rateLimited: (seconds: string) => string },
  error: unknown,
): string {
  if (error instanceof CatalogError && (error.status === 429 || error.code === 'RATE_LIMITED')) {
    return copy.rateLimited(error.retryAfter || '60');
  }
  return loadErrorText(copy, error);
}

export function ReviewsSection({
  lang,
  target,
  targetId,
}: {
  lang: Locale;
  target: 'product' | 'vendor';
  targetId: string;
}) {
  const ratingsEnabled = useFeature('ratings');
  const t = reviewsCopy[lang];
  const basePath = target === 'vendor' ? `/vendors/${encodeURIComponent(targetId)}/reviews/` : `/products/${encodeURIComponent(targetId)}/reviews/`;

  const query = useInfiniteQuery<ReviewPage>({
    queryKey: ['public', target, targetId, 'reviews'],
    enabled: ratingsEnabled === true && Boolean(targetId),
    initialPageParam: null as string | null,
    retry: false,
    queryFn: ({ pageParam, signal }) =>
      catalog<ReviewPage>(
        `${basePath}?limit=10${typeof pageParam === 'string' && pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ''}`,
        signal,
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });

  if (ratingsEnabled === false) return null;
  if (query.isError && query.error instanceof NotFoundError) return null;

  if (query.isError && !query.data) {
    return (
      <section aria-labelledby="reviews-heading" className="border-t border-border pt-s32">
        <h2 id="reviews-heading" className="display text-web-2xl text-ink">
          {t.heading}
        </h2>
        <div className="mt-s16">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-s16">
              <div>
                <p className="font-bold text-ink">{t.error.title}</p>
                <p className="mt-s4 text-web-sm text-ink-2">{reviewErrorMessage(t.error, query.error)}</p>
              </div>
              <Button type="button" variant="secondary" onClick={() => void query.refetch()}>
                {t.retry}
              </Button>
            </div>
          </Card>
        </div>
      </section>
    );
  }

  const firstPage = query.data?.pages[0];
  const summary = firstPage?.summary;
  if (!summary || !summary.ratingCount || summary.ratingCount <= 0 || summary.ratingAvg == null) {
    return null;
  }

  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  const avgFormatted = summary.ratingAvg.toFixed(1);
  const countFormatted = formatNumber(summary.ratingCount);

  return (
    <section aria-labelledby="reviews-heading" className="border-t border-border pt-s32">
      <div className="flex flex-wrap items-center justify-between gap-s12">
        <h2 id="reviews-heading" className="display text-web-2xl text-ink">
          {t.heading}
        </h2>
        <div className="flex items-center gap-s8">
          <StarRating
            value={summary.ratingAvg}
            label={t.summaryLabel(avgFormatted, countFormatted)}
          />
          <span className="font-bold text-ink">{avgFormatted}</span>
          <span className="text-web-sm text-ink-2">({t.countLabel(countFormatted)})</span>
        </div>
      </div>

      {items.length > 0 && (
        <ul className="mt-s20 grid gap-s16 md:grid-cols-2">
          {items.map((review) => (
            <li key={review.id}>
              <Card>
                <div className="flex flex-wrap items-center justify-between gap-s8">
                  <bdi className="font-bold text-ink">{review.authorName}</bdi>
                  <time dateTime={review.createdAt} className="text-web-xs text-ink-2">
                    {formatRiyadhDate(lang, review.createdAt)}
                  </time>
                </div>
                <div className="mt-s8">
                  <StarRating
                    value={review.stars}
                    size="sm"
                    label={t.reviewStarsLabel(formatNumber(review.stars))}
                  />
                </div>
                {review.comment && (
                  <p className="mt-s12 whitespace-pre-line text-web-sm text-ink-2">
                    <bdi>{review.comment}</bdi>
                  </p>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-s20">
        <LoadMore
          hasMore={Boolean(query.hasNextPage)}
          loading={query.isFetchingNextPage}
          error={query.isFetchNextPageError ? reviewErrorMessage(t.error, query.error) : undefined}
          label={t.loadMore}
          loadingLabel={t.loadingMore}
          retryLabel={t.retry}
          onLoadMore={() => void query.fetchNextPage()}
        />
      </div>
    </section>
  );
}
