export const FEED_LISTING_IMAGES = Symbol('FEED_LISTING_IMAGES');

/** The listing photos in the media module: `feed.listing-image`, public (feed.md §5). */
export interface FeedListingImages {
  /** MEDIA_NOT_FOUND unless each id is a `feed.listing-image` the user uploaded, MEDIA_NOT_READY unless it is confirmed; both with `details.mediaId`. */
  assertUsable(mediaIds: readonly string[], userId: string): Promise<void>;
  /** The stable public URL of each ready file, by id. */
  urlsOf(mediaIds: readonly string[]): Promise<ReadonlyMap<string, string>>;
}
