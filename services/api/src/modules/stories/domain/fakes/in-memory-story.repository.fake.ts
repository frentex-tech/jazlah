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
            (filter.status === undefined || story.status === filter.status),
        ),
        page,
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
    if (this.rows.some((row) => row.orderId === story.orderId)) {
      return Promise.reject(new AppError(ErrorCode.STORY_ALREADY_EXISTS));
    }
    const index = this.nextId++;
    const saved: Story = {
      ...story,
      id: `story-${String(index).padStart(4, '0')}`,
      status: 'pending',
      rejectionReason: null,
      reviewedBy: null,
      reviewedAt: null,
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
}
