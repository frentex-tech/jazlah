import type { FeedListingFields } from './feed-listing-fields.type';
import type { FeedListingStatus } from './feed-listing-status.type';

/** What an owner write changes on a listing: fields, and the status and clock of §2.2. */
export type FeedListingWrite = Partial<FeedListingFields> & {
  status?: FeedListingStatus;
  expiresAt?: Date;
  deletedAt?: Date;
};
