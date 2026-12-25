import type { MyFeedListingView } from './my-feed-listing-view.type';

/** A page of the owner's listings. */
export type MyFeedListingPage = Readonly<{
  items: MyFeedListingView[];
  nextCursor: string | null;
}>;
