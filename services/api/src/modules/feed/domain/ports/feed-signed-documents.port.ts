import type { FeedSignedFile } from '../feed-signed-file.type';

export const FEED_SIGNED_DOCUMENTS = Symbol('FEED_SIGNED_DOCUMENTS');

/** Seller documents (`feed.seller-document`, private) as signed URLs, signed on every call. */
export interface FeedSignedDocuments {
  /** By media id; a missing or unready file is left out. */
  signedOf(
    mediaIds: readonly string[],
  ): Promise<ReadonlyMap<string, FeedSignedFile>>;
}
