import type { ChatImageLink } from '../chat-image-link.type';
import type { ChatMediaFile } from '../chat-media-file.type';
import type { ChatMedia } from '../ports/chat-media.port';

/** ChatMedia in memory: a signed-looking link per ready file, valid 5 minutes from `now` (unit tests only). */
export class InMemoryChatMedia implements ChatMedia {
  files: ChatMediaFile[] = [];

  constructor(private readonly now: () => Date) {}

  findFile(id: string): Promise<ChatMediaFile | null> {
    return Promise.resolve(this.files.find((file) => file.id === id) ?? null);
  }

  links(ids: readonly string[]): Promise<ReadonlyMap<string, ChatImageLink>> {
    const expiresAt = new Date(this.now().getTime() + 300_000);
    return Promise.resolve(
      new Map(
        this.files
          .filter((file) => file.isReady && ids.includes(file.id))
          .map((file) => [
            file.id,
            {
              url: `https://storage.test/private/${file.id}?signed=${expiresAt.getTime()}`,
              expiresAt,
              contentType: 'image/webp',
            },
          ]),
      ),
    );
  }
}
