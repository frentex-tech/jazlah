'use client';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Button, Card, LoadMore, StarRating } from '@jazlah/ui';
import { formatNumber } from '@jazlah/ui/format';
import { NotFoundError, catalog, type ReviewPage } from '@/catalog';
import { reviewsCopy } from '@/content/reviews';
import { useFeature } from '@/features/settings/useFeatures';
import { formatRiyadhDate, loadErrorText } from '@/features/shared/display';
import type { Locale } from '@/site';

export function ReviewsSection({
  lang,
  target,
  targetId,
  className = '',
}: {
  lang: Locale;
  target: 'product' | 'vendor';
  targetId: string;
  className?: string;
}) {
  const ratingsEnabled = useFeature('ratings');
  const t = reviewsCopy[lang];
  const basePath = target === 'vendor' ? `/vendors/${encodeURIComponent(targetId)}/reviews/` : `/products/${encodeURIComponent(targetId)}/reviews/`;

  const query = useInfiniteQuery<ReviewPage>({
    queryKey: ['public', target, targetId, 'reviews'],
    enabled: ratingsEnabled === true,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    initialPageParam: null as string | null,
    retry: false,
    queryFn: ({ pageParam, signal }) =>
      catalog<ReviewPage>(
        `${basePath}?limit=10${typeof pageParam === 'string' && pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ''}`,
        signal,
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });

  if (!ratingsEnabled) return null;
  if (query.isError && query.error instanceof NotFoundError) return null;

  if (query.isError && !query.data) {
    return (
      <section aria-labelledby="reviews-heading" className={`border-t border-border pt-s32 ${className}`}>
        <h2 id="reviews-heading" className="display text-web-2xl text-ink">
          {t.heading}
        </h2>
        <div className="mt-s16">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-s16">
              <div>
                <p className="font-bold text-ink">{t.error.title}</p>
                <p className="mt-s4 text-web-sm text-ink-2">{loadErrorText(t.error, query.error)}</p>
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
  if (!summary?.ratingCount || summary.ratingAvg === null) return null;

  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  const avgFormatted = summary.ratingAvg.toFixed(1);

  return (
    <section aria-labelledby="reviews-heading" className={`border-t border-border pt-s32 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-s12">
        <h2 id="reviews-heading" className="display text-web-2xl text-ink">
          {t.heading}
        </h2>
        <div className="flex items-center gap-s8">
          <StarRating
            value={summary.ratingAvg}
            label={t.summaryLabel(avgFormatted, summary.ratingCount)}
          />
          <span className="font-bold text-ink">{avgFormatted}</span>
          <span className="text-web-sm text-ink-2">({t.countLabel(summary.ratingCount)})</span>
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
          error={query.isFetchNextPageError ? loadErrorText(t.error, query.error) : undefined}
          label={t.loadMore}
          loadingLabel={t.loadingMore}
          retryLabel={t.retry}
          onLoadMore={() => void query.fetchNextPage()}
        />
      </div>
    </section>
  );
}
