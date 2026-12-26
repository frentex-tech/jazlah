import type { AdminFeedType } from '../admin-feed-type.type';
import type { FeedType } from '../feed-type.type';
import type { FeedTypeChanges } from '../feed-type-changes.type';
import type { NewFeedType } from '../new-feed-type.type';

export const FEED_TYPES = Symbol('FEED_TYPES');

/** The feed types (`feed_types`), ordered by `sortOrder` then the AR name. */
export interface FeedTypesRepository {
  /** The visible types (`GET /public/feed/types`). */
  listVisible(): Promise<FeedType[]>;
  /** Every type, or the visible ones, with its listings live at `now` (the admin list). */
  listForAdmin(includeHidden: boolean, now: Date): Promise<AdminFeedType[]>;
  /** The types with these ids, any visibility; unknown ids are left out. */
  findByIds(ids: readonly string[]): Promise<FeedType[]>;
  /** One type with its listings live at `now`, or null. */
  findForAdmin(id: string, now: Date): Promise<AdminFeedType | null>;
  /** Locks the type's row for this transaction; the type, or null when unknown. */
  lockForWrite(id: string): Promise<FeedType | null>;
  /** The new type, or null when the code is taken (nothing is written then). */
  create(type: NewFeedType): Promise<FeedType | null>;
  update(id: string, changes: FeedTypeChanges): Promise<void>;
}
