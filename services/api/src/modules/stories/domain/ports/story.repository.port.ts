import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { NewStory } from '../new-story.type';
import type { StoryListFilter } from '../story-list-filter.type';
import type { StoryReview } from '../story-review.type';
import type { Story } from '../story.type';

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

  /** Saves a new pending story; STORY_ALREADY_EXISTS when its order has one. */
  create(story: NewStory): Promise<Story>;

  /** Records the review. Call after `lockById`. */
  review(id: string, review: StoryReview): Promise<void>;
}
