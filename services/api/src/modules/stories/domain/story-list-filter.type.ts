import type { StoryAuthorType } from './story-author-type.type';
import type { StoryStatus } from './story-status.type';

/** Which stories a list shows; empty for all. */
export type StoryListFilter = Readonly<{
  /** One author's (the customer's own stories). */
  userId?: string;
  /** One store's (a vendor's own stories). */
  vendorId?: string;
  status?: StoryStatus;
  authorTypes?: readonly StoryAuthorType[];
  /** Live at that time only: approved and not yet expired. */
  liveAt?: Date;
  /** Approved and expired by that time only. */
  expiredAt?: Date;
}>;
