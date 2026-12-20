import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { keysetPage } from '@common/pagination/keyset-page.fake';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { NewStory } from '../new-story.type';
import type { StoryRepository } from '../ports/story.repository.port';
import type { StoryListFilter } from '../story-list-filter.type';
import type { StoryReview } from '../story-review.type';
import type { Story } from '../story.type';
import type { StoryAuthorType } from '../story-author-type.type';
import type { StoryCounts } from '../story-counts.type';

/**
 * StoryRepository in memory (unit tests only): ids are counters, one story per order
 * (STORY_ALREADY_EXISTS, as the database's `stories_order_id_key`), each new story one
 * second after the last. `locks` counts the row locks taken; `rows` is replaced on every
 * write, so a fake transaction can put it back.
 */
export class InMemoryStoryRepository implements StoryRepository {
  rows: readonly Story[] = [];
  locks = 0;
  private nextId = 1;

  constructor(private readonly start = new Date('2026-11-30T09:00:00.000Z')) {}

  list(filter: StoryListFilter, page: PageRequest): Promise<Page<Story>> {
    return Promise.resolve(
      keysetPage(
        this.rows.filter(
          (story) =>
            (filter.userId === undefined || story.userId === filter.userId) &&
            (filter.vendorId === undefined ||
              story.vendorId === filter.vendorId) &&
            (filter.status === undefined || story.status === filter.status) &&
            (filter.authorTypes === undefined ||
              filter.authorTypes.includes(story.authorType)) &&
            (filter.liveAt === undefined || isLive(story, filter.liveAt)) &&
            (filter.expiredAt === undefined ||
              isExpired(story, filter.expiredAt)),
        ),
        page,
      ),
    );
  }

  hasActiveVendorStoryOn(mediaId: string, now: Date): Promise<boolean> {
    return Promise.resolve(
      this.rows.some(
        (row) =>
          row.mediaId === mediaId &&
          row.authorType === 'vendor' &&
          (row.status === 'pending' || isLive(row, now)),
      ),
    );
  }

  findById(id: string): Promise<Story | null> {
    return Promise.resolve(this.rows.find((row) => row.id === id) ?? null);
  }

  findByOrder(orderId: string): Promise<Story | null> {
    return Promise.resolve(
      this.rows.find((row) => row.orderId === orderId) ?? null,
    );
  }

  lockById(id: string): Promise<Story | null> {
    this.locks += 1;
    return this.findById(id);
  }

  create(story: NewStory): Promise<Story> {
    if (
      story.orderId !== null &&
      this.rows.some((row) => row.orderId === story.orderId)
    ) {
      return Promise.reject(new AppError(ErrorCode.STORY_ALREADY_EXISTS));
    }
    const index = this.nextId++;
    const saved: Story = {
      ...story,
      id: `story-${String(index).padStart(4, '0')}`,
      viewCount: 0,
      rejectionReason: null,
      createdAt: new Date(this.start.getTime() + index * 1_000),
    };
    this.rows = [...this.rows, saved];
    return Promise.resolve(saved);
  }

  review(id: string, review: StoryReview): Promise<void> {
    this.rows = this.rows.map((row) =>
      row.id === id ? { ...row, ...review } : row,
    );
    return Promise.resolve();
  }

  live(
    now: Date,
    authorTypes: readonly StoryAuthorType[],
    limit: number,
  ): Promise<Story[]> {
    return Promise.resolve(
      [...this.rows]
        .filter(
          (story) =>
            isLive(story, now) && authorTypes.includes(story.authorType),
        )
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit),
    );
  }

  addView(id: string, now: Date): Promise<boolean> {
    const story = this.rows.find((row) => row.id === id);
    if (story === undefined || !isLive(story, now))
      return Promise.resolve(false);
    this.rows = this.rows.map((row) =>
      row.id === id ? { ...row, viewCount: row.viewCount + 1 } : row,
    );
    return Promise.resolve(true);
  }

  counts(now: Date): Promise<StoryCounts> {
    const counts = {
      pending: 0,
      approved: 0,
      rejected: 0,
      hidden: 0,
      expired: 0,
    };
    for (const row of this.rows) {
      counts[isExpired(row, now) ? 'expired' : row.status] += 1;
    }
    return Promise.resolve(counts);
  }

  publishedSince(since: Date): Promise<number> {
    return Promise.resolve(
      this.rows.filter(
        (row) => row.publishedAt !== null && row.publishedAt >= since,
      ).length,
    );
  }

  averageReviewMinutesSince(since: Date): Promise<number | null> {
    const minutes = this.rows
      .filter(
        (row) =>
          (row.status === 'approved' || row.status === 'rejected') &&
          row.authorType !== 'platform' &&
          row.reviewedAt !== null &&
          row.reviewedAt >= since,
      )
      .map(
        (row) => (row.reviewedAt!.getTime() - row.createdAt.getTime()) / 60_000,
      );
    return Promise.resolve(
      minutes.length === 0
        ? null
        : minutes.reduce((sum, value) => sum + value, 0) / minutes.length,
    );
  }
}

function isLive(story: Story, now: Date): boolean {
  return (
    story.status === 'approved' &&
    story.expiresAt !== null &&
    story.expiresAt > now
  );
}

function isExpired(story: Story, now: Date): boolean {
  return (
    story.status === 'approved' &&
    story.expiresAt !== null &&
    story.expiresAt <= now
  );
}
