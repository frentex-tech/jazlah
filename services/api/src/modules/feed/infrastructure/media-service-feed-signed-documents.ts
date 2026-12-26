import { Injectable } from '@nestjs/common';
import { MediaService } from '@modules/media';
import type { FeedSignedFile } from '../domain/feed-signed-file.type';
import type { FeedSignedDocuments } from '../domain/ports/feed-signed-documents.port';

/** `FeedSignedDocuments` through MediaService: a presigned GET per ready private file. */
@Injectable()
export class MediaServiceFeedSignedDocuments implements FeedSignedDocuments {
  constructor(private readonly media: MediaService) {}

  async signedOf(
    mediaIds: readonly string[],
  ): Promise<ReadonlyMap<string, FeedSignedFile>> {
    const files = await this.media.findFiles([...new Set(mediaIds)]);
    const signed = await Promise.all(
      files.map(async (file) => {
        if (file.status !== 'ready' || file.contentType === null) return [];
        const link = await this.media.getDownloadLink(file.id);
        // A public file has no expiry, so it is no signed document.
        return link.expiresAt === null
          ? []
          : [
              [
                file.id,
                {
                  url: link.url,
                  expiresAt: link.expiresAt,
                  contentType: file.contentType,
                },
              ] as const,
            ];
      }),
    );
    return new Map(signed.flat());
  }
}
