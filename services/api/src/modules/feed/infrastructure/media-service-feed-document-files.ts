import { Injectable } from '@nestjs/common';
import { MediaService } from '@modules/media';
import type { FeedDocumentFile } from '../domain/feed-document-file.type';
import type { FeedDocumentFiles } from '../domain/ports/feed-document-files.port';

/** `FeedDocumentFiles` through MediaService. */
@Injectable()
export class MediaServiceFeedDocumentFiles implements FeedDocumentFiles {
  constructor(private readonly media: MediaService) {}

  async find(id: string): Promise<FeedDocumentFile | null> {
    const [file] = await this.media.findFiles([id]);
    return file === undefined
      ? null
      : {
          id: file.id,
          ownerId: file.ownerId,
          purpose: file.purpose,
          isReady: file.status === 'ready',
        };
  }
}
