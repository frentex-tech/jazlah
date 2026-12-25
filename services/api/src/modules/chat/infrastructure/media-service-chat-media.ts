import { Injectable } from '@nestjs/common';
import { MediaService } from '@modules/media';
import type { ChatImageLink } from '../domain/chat-image-link.type';
import type { ChatMediaFile } from '../domain/chat-media-file.type';
import type { ChatMedia } from '../domain/ports/chat-media.port';

/** `ChatMedia` on MediaService: files, and a signed GET per read (private bucket). */
@Injectable()
export class MediaServiceChatMedia implements ChatMedia {
  constructor(private readonly media: MediaService) {}

  async findFile(id: string): Promise<ChatMediaFile | null> {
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

  async links(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, ChatImageLink>> {
    const ready = (await this.media.findFiles([...new Set(ids)])).filter(
      (file) => file.status === 'ready',
    );
    const links = await Promise.all(
      ready.map((file) => this.media.getDownloadLink(file.id)),
    );
    return new Map(
      ready.map((file, index) => [
        file.id,
        { ...links[index], contentType: file.contentType },
      ]),
    );
  }
}
