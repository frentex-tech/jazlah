import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import {
  CHAT_MESSAGES,
  type ChatMessageRepository,
} from '../domain/ports/chat-message.repository.port';
import { ChatMessagePresenter } from './chat-message-presenter';
import type { TranscriptMessage } from './transcript-message.type';
import type { TranscriptQuery } from './transcript-query.type';

/**
 * A reported conversation's transcript for moderation (#150, chat.md §9), with no visibility
 * check: moderation checks the report and writes its audit row before calling. Oldest first,
 * only `createdAt <= until` (the report time, so later messages stay unread), the next page
 * strictly after the cursor, with signed image URLs.
 */
@Injectable()
export class ReadConversationTranscriptUseCase {
  constructor(
    @Inject(CHAT_MESSAGES)
    private readonly messages: Pick<ChatMessageRepository, 'listOldestFirst'>,
    @Inject(ChatMessagePresenter)
    private readonly presenter: Pick<ChatMessagePresenter, 'present'>,
  ) {}

  /** A page of the transcript, oldest first; an unknown conversation has none. */
  async execute(input: TranscriptQuery): Promise<Page<TranscriptMessage>> {
    const page = await this.messages.listOldestFirst(
      input.conversationId,
      input.until,
      input.page,
    );
    const views = await this.presenter.present(page.items);
    return {
      items: views.map(({ message, image }) => ({
        id: message.id,
        senderId: message.senderId,
        type: message.type,
        body: message.body,
        // chat.image files are private, so their links always expire.
        image:
          image === null || image.expiresAt === null
            ? null
            : {
                url: image.url,
                expiresAt: image.expiresAt,
                contentType: image.contentType,
              },
        readAt: message.readAt,
        createdAt: message.createdAt,
      })),
      nextCursor: page.nextCursor,
    };
  }
}
