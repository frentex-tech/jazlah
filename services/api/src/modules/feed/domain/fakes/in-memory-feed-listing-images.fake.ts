import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FeedListingImages } from '../ports/feed-listing-images.port';

/** An uploaded file as the fake knows it. */
export type FakeFeedListingFile = Readonly<{
  id: string;
  ownerId: string;
  purpose: string;
  isReady: boolean;
}>;

/** FeedListingImages in memory (unit tests only): URLs are `https://media.test/<id>` for ready files. */
export class InMemoryFeedListingImages implements FeedListingImages {
  constructor(readonly files: FakeFeedListingFile[] = []) {}

  assertUsable(mediaIds: readonly string[], userId: string): Promise<void> {
    for (const mediaId of mediaIds) {
      const file = this.files.find((found) => found.id === mediaId);
      if (
        file === undefined ||
        file.ownerId !== userId ||
        file.purpose !== 'feed.listing-image'
      ) {
        return Promise.reject(
          new AppError(ErrorCode.MEDIA_NOT_FOUND, { details: { mediaId } }),
        );
      }
      if (!file.isReady) {
        return Promise.reject(
          new AppError(ErrorCode.MEDIA_NOT_READY, { details: { mediaId } }),
        );
      }
    }
    return Promise.resolve();
  }

  urlsOf(mediaIds: readonly string[]): Promise<ReadonlyMap<string, string>> {
    return Promise.resolve(
      new Map(
        this.files
          .filter((file) => file.isReady && mediaIds.includes(file.id))
          .map((file) => [file.id, `https://media.test/${file.id}`]),
      ),
    );
  }
}
