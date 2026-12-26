import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  FEED_LISTINGS,
  type FeedListingRepository,
} from '../domain/ports/feed-listing.repository.port';
import type { BrowseFeedListingsQuery } from './browse-feed-listings-query.type';
import { encodeFeedSortCursor } from './encode-feed-sort-cursor';
import type { FeedListingBrowsePage } from './feed-listing-browse-page.type';
import { FeedListingViews } from './feed-listing-views';
import { hashFeedQuery } from './hash-feed-query';
import { readFeedSortCursor } from './read-feed-sort-cursor';

/**
 * `GET /public/feed/listings` (feed.md §4.1): live listings (`active`, not expired) by the
 * filters, in the asked order with ties by id, a page from the cursor, and the count of
 * every match. VALIDATION_FAILED for `priceMin > priceMax`, `nearest` without `near`, and
 * a cursor of another query.
 */
@Injectable()
export class BrowseFeedListingsUseCase {
  constructor(
    @Inject(FEED_LISTINGS)
    private readonly listings: Pick<FeedListingRepository, 'browse'>,
    @Inject(FeedListingViews)
    private readonly views: Pick<FeedListingViews, 'of'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    query: BrowseFeedListingsQuery,
  ): Promise<FeedListingBrowsePage> {
    const { cursor, limit, ...filters } = query;
    if (
      filters.priceMin !== undefined &&
      filters.priceMax !== undefined &&
      filters.priceMin > filters.priceMax
    ) {
      throw invalid('priceMax', 'atLeastPriceMin');
    }
    if (filters.sort === 'nearest' && filters.near === undefined) {
      throw invalid('near', 'requiredForNearest');
    }
    const filterHash = hashFeedQuery(filters);
    const after = readFeedSortCursor(
      cursor,
      filterHash,
      filters.sort === 'newest'
        ? 'string'
        : filters.sort === 'nearest'
          ? 'number'
          : 'integer',
    );
    const { rows, totalCount } = await this.listings.browse(
      { ...filters, after, limit },
      this.clock.now(),
    );
    const shown = rows.slice(0, limit);
    const last = shown.at(-1);
    return {
      items: await this.views.of(
        shown.map((row) => row.listing),
        new Map(shown.map((row) => [row.listing.id, row.distanceMeters])),
      ),
      nextCursor:
        rows.length > limit && last !== undefined
          ? encodeFeedSortCursor({
              sortValue: last.sortValue,
              id: last.listing.id,
              filterHash,
            })
          : null,
      totalCount,
    };
  }
}

function invalid(field: string, constraint: string): AppError {
  return new AppError(ErrorCode.VALIDATION_FAILED, {
    details: [{ field, constraints: [constraint] }],
  });
}
