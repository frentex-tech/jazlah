import { Inject, Injectable } from '@nestjs/common';
import type { ChatImageLink } from '../domain/chat-image-link.type';
import type { ChatMessage } from '../domain/chat-message.type';
import { CHAT_MEDIA, type ChatMedia } from '../domain/ports/chat-media.port';
import type { ChatMessageView } from './chat-message-view.type';

/** Messages with fresh read links of their images, in one media call per page (chat.md §8). */
@Injectable()
export class ChatMessagePresenter {
  constructor(
    @Inject(CHAT_MEDIA) private readonly media: Pick<ChatMedia, 'links'>,
  ) {}

  async present(messages: readonly ChatMessage[]): Promise<ChatMessageView[]> {
    const ids = messages.flatMap((message) =>
      message.mediaId === null ? [] : [message.mediaId],
    );
    const links =
      ids.length === 0
        ? new Map<string, ChatImageLink>()
        : await this.media.links(ids);
    return messages.map((message) => ({
      message,
      image:
        message.mediaId === null ? null : (links.get(message.mediaId) ?? null),
    }));
  }
}
