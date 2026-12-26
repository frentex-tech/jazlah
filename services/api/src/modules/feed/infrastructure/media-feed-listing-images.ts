import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { MediaService } from '@modules/media';
import type { FeedListingImages } from '../domain/ports/feed-listing-images.port';

/** The upload purpose of listing photos (UPLOAD_PURPOSES, feed.md §5). */
const PURPOSE = 'feed.listing-image';

/** `FeedListingImages` on the media module (the vendors pattern for MEDIA_NOT_FOUND / MEDIA_NOT_READY). */
@Injectable()
export class MediaFeedListingImages implements FeedListingImages {
  constructor(private readonly media: MediaService) {}

  async assertUsable(
    mediaIds: readonly string[],
    userId: string,
  ): Promise<void> {
    const files = await this.media.findFiles(mediaIds);
    for (const mediaId of mediaIds) {
      const file = files.find((found) => found.id === mediaId);
      if (
        file === undefined ||
        file.ownerId !== userId ||
        file.purpose !== PURPOSE
      ) {
        throw new AppError(ErrorCode.MEDIA_NOT_FOUND, { details: { mediaId } });
      }
      if (file.status !== 'ready') {
        throw new AppError(ErrorCode.MEDIA_NOT_READY, { details: { mediaId } });
      }
    }
  }

  urlsOf(mediaIds: readonly string[]): Promise<ReadonlyMap<string, string>> {
    return this.media.getPublicUrls(mediaIds);
  }
}
