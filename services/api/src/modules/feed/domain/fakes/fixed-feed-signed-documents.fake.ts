import type { FeedSignedFile } from '../feed-signed-file.type';
import type { FeedSignedDocuments } from '../ports/feed-signed-documents.port';

/** FeedSignedDocuments signing every id to a fixed URL (unit tests only); `signed` counts the ids asked for. */
export class FixedFeedSignedDocuments implements FeedSignedDocuments {
  readonly signed: string[] = [];

  constructor(private readonly expiresAt: Date) {}

  signedOf(
    mediaIds: readonly string[],
  ): Promise<ReadonlyMap<string, FeedSignedFile>> {
    this.signed.push(...mediaIds);
    return Promise.resolve(
      new Map(
        mediaIds.map((id) => [
          id,
          {
            url: `https://storage.test/${id}?signed`,
            expiresAt: this.expiresAt,
            contentType: 'image/jpeg',
          },
        ]),
      ),
    );
  }
}
