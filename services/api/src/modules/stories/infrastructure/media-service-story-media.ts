import { Injectable } from '@nestjs/common';
import { MediaService } from '@modules/media';
import type { StoryMedia } from '../domain/ports/story-media.port';
import type { StoryMediaFile } from '../domain/story-media-file.type';

/** The stories module's view of uploaded files, through MediaService. */
@Injectable()
export class MediaServiceStoryMedia implements StoryMedia {
  constructor(private readonly media: MediaService) {}

  async findFile(id: string): Promise<StoryMediaFile | null> {
    const [file] = await this.media.findFiles([id]);
    return file === undefined
      ? null
      : {
          id: file.id,
          ownerId: file.ownerId,
          purpose: file.purpose,
          isReady: file.status === 'ready',
          contentType: file.contentType,
          durationMs: file.durationMs ?? null,
        };
  }

  publicUrls(ids: readonly string[]): Promise<ReadonlyMap<string, string>> {
    return this.media.getPublicUrls(ids);
  }
}
