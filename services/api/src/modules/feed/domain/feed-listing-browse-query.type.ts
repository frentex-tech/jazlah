import type { FeedListingSort } from './feed-listing-sort.type';
import type { FeedLocation } from './feed-location.type';

/** The public listings asked for (feed.md §4.1): filters, the order, and where the page starts. */
export type FeedListingBrowseQuery = Readonly<{
  typeId?: string;
  city?: string;
  priceMin?: number;
  priceMax?: number;
  deliveryAvailable?: boolean;
  q?: string;
  near?: FeedLocation;
  sort: FeedListingSort;
  /** The last item of the previous page: its sort value (ISO `createdAt`, price, or metres) and id. */
  after: Readonly<{ sortValue: string | number; id: string }> | null;
  limit: number;
  /** Users whose posts stay out (those a signed-in viewer blocked, #998); none when absent. */
  hiddenUserIds?: readonly string[];
}>;
