import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  USER_BLOCK_READER,
  type UserBlockReader,
} from '@common/conversation-context/user-block-reader.port';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { FEED_NO_DISTANCE } from '../domain/feed-no-distance.constants';
import {
  FEED_BUY_REQUESTS,
  type FeedBuyRequestRepository,
} from '../domain/ports/feed-buy-request.repository.port';
import {
  FEED_FIRST_NAMES,
  type FeedFirstNames,
} from '../domain/ports/feed-first-names.port';
import type { BrowseFeedBuyRequestsQuery } from './browse-feed-buy-requests-query.type';
import { encodeFeedSortCursor } from './encode-feed-sort-cursor';
import type { FeedBuyRequestBoardView } from './feed-buy-request-board-view.type';
import { hashFeedQuery } from './hash-feed-query';
import { loadFeedBuyRequestViews } from './load-feed-buy-request-views';
import { readFeedSortCursor } from './read-feed-sort-cursor';

/**
 * The public buy-request board (feed.md §4.1): open requests that are not expired,
 * filtered by type and city, newest first or nearest to `near` (requests without a
 * location last, ties by id), with `totalCount` of every match. `nearest` without `near`
 * is VALIDATION_FAILED on `near`; a cursor of another query is VALIDATION_FAILED on `cursor`.
 */
@Injectable()
export class BrowseFeedBuyRequestsUseCase {
  constructor(
    @Inject(FEED_BUY_REQUESTS)
    private readonly requests: Pick<FeedBuyRequestRepository, 'board'>,
    @Inject(FEED_FIRST_NAMES) private readonly names: FeedFirstNames,
    @Inject(CLOCK) private readonly clock: Clock,
    @Optional()
    @Inject(USER_BLOCK_READER)
    private readonly blocks?: Pick<UserBlockReader, 'blockedBy'>,
  ) {}

  async execute(
    query: BrowseFeedBuyRequestsQuery,
    viewerId?: string,
  ): Promise<FeedBuyRequestBoardView> {
    const { typeId, city, near, sort, cursor, limit } = query;
    if (sort === 'nearest' && near === null) {
      throw new AppError(ErrorCode.VALIDATION_FAILED, {
        details: [{ field: 'near', constraints: ['requiredForNearest'] }],
      });
    }
    const filterHash = hashFeedQuery({
      list: 'buy-requests',
      typeId,
      city,
      near,
      sort,
    });
    const after = readFeedSortCursor(
      cursor,
      filterHash,
      sort === 'newest' ? 'string' : 'number',
    );
    const now = this.clock.now();
    const page = await this.requests.board(
      {
        typeId,
        city,
        near,
        sort,
        after,
        limit,
        hiddenUserIds: await this.hidden(viewerId),
      },
      now,
    );
    const items = await loadFeedBuyRequestViews(
      this.names,
      page.rows.map((row) => row.request),
      now,
      new Map(page.rows.map((row) => [row.request.id, row.distanceM])),
    );
    const last = page.rows.at(-1);
    return {
      items,
      nextCursor:
        page.hasMore && last !== undefined
          ? encodeFeedSortCursor({
              sortValue:
                sort === 'newest'
                  ? last.request.createdAt.toISOString()
                  : (last.distanceM ?? FEED_NO_DISTANCE),
              id: last.request.id,
              filterHash,
            })
          : null,
      totalCount: page.totalCount,
    };
  }

  /** The users the signed-in viewer blocked (#998); none for a guest or without chat. */
  private async hidden(viewerId?: string): Promise<readonly string[]> {
    return viewerId === undefined || this.blocks === undefined
      ? []
      : this.blocks.blockedBy(viewerId);
  }
}
