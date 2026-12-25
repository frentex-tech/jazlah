import type { FeedListingView } from './feed-listing-view.type';

/** A listing for a signed-in viewer (feed.md §3.3). */
export type FeedListingDetailView = FeedListingView &
  Readonly<{
    sellerPhone: string | null;
    isMine: boolean;
    canChat: boolean;
    blockedByMe: boolean;
    blockedMe: boolean;
  }>;
