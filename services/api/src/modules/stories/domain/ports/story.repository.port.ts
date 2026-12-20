import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { NewStory } from '../new-story.type';
import type { StoryListFilter } from '../story-list-filter.type';
import type { StoryReview } from '../story-review.type';
import type { Story } from '../story.type';
import type { StoryAuthorType } from '../story-author-type.type';
import type { StoryCounts } from '../story-counts.type';

export const STORY_REPOSITORY = Symbol('STORY_REPOSITORY');

/** Where stories are kept (table `stories`). */
export interface StoryRepository {
  /** One page, newest first, matching `filter`. */
  list(filter: StoryListFilter, page: PageRequest): Promise<Page<Story>>;

  findById(id: string): Promise<Story | null>;

  /** The story posted for an order; null for none. */
  findByOrder(orderId: string): Promise<Story | null>;

  /** The story with its row locked for the rest of the transaction (`SELECT … FOR UPDATE`); null for none. */
  lockById(id: string): Promise<Story | null>;

  /** Whether a store's story on this file is pending or showing at `now`. */
  hasActiveVendorStoryOn(mediaId: string, now: Date): Promise<boolean>;

  /** Saves a new story; STORY_ALREADY_EXISTS when its order has one. */
  create(story: NewStory): Promise<Story>;

  /** Records the review. Call after `lockById`. */
  review(id: string, review: StoryReview): Promise<void>;

  /** The live stories (approved, `expiresAt` after `now`) of those authors, newest first, at most `limit`. */
  live(
    now: Date,
    authorTypes: readonly StoryAuthorType[],
    limit: number,
  ): Promise<Story[]>;

  /** Counts one more view of a live story; false when it is not live (or missing). */
  addView(id: string, now: Date): Promise<boolean>;

  /** How many stories are in each state, `approved` live at `now` only and `expired` the approved ones past their end. */
  counts(now: Date): Promise<StoryCounts>;

  /** How many stories were published at or after `since`. */
  publishedSince(since: Date): Promise<number>;

  /** Average minutes from posting to approve or reject, of stories reviewed at or after `since` (Jazlah's own left out); null for none. */
  averageReviewMinutesSince(since: Date): Promise<number | null>;
}
