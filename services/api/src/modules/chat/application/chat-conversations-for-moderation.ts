import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import {
  CHAT_MESSAGES,
  type ChatMessageRepository,
} from '../domain/ports/chat-message.repository.port';
import {
  CHAT_PARTICIPANTS,
  type ChatParticipants,
} from '../domain/ports/chat-participants.port';
import {
  CONVERSATIONS,
  type ConversationRepository,
} from '../domain/ports/conversation.repository.port';
import { ChatMessagePresenter } from './chat-message-presenter';
import type { ModeratedConversation } from './moderated-conversation.type';
import type { TranscriptMessage } from './transcript-message.type';
import type { TranscriptQuery } from './transcript-query.type';

/**
 * What moderation (#150, chat.md §9) reads of a reported conversation, with no visibility
 * check: moderation checks the report and writes its audit row before calling. The
 * transcript is oldest first, only `createdAt <= until` (the report time, so later
 * messages stay unread), the next page strictly after the cursor, with signed image URLs.
 */
@Injectable()
export class ChatConversationsForModeration {
  constructor(
    @Inject(CONVERSATIONS)
    private readonly conversations: Pick<ConversationRepository, 'findById'>,
    @Inject(CHAT_MESSAGES)
    private readonly messages: Pick<ChatMessageRepository, 'listOldestFirst'>,
    @Inject(CHAT_PARTICIPANTS) private readonly participants: ChatParticipants,
    @Inject(ChatMessagePresenter)
    private readonly presenter: Pick<ChatMessagePresenter, 'present'>,
  ) {}

  /** The conversation with its participants (buyer first); null for none. */
  async find(conversationId: string): Promise<ModeratedConversation | null> {
    const conversation = await this.conversations.findById(conversationId);
    if (conversation === null) return null;
    const { buyerId, sellerId } = conversation;
    const people = await this.participants.describe([buyerId, sellerId]);
    return {
      id: conversation.id,
      participants: [
        { id: buyerId, name: people.get(buyerId)?.name ?? null },
        { id: sellerId, name: people.get(sellerId)?.name ?? null },
      ],
      context: { type: conversation.contextType, id: conversation.contextId },
    };
  }

  /** A page of the transcript, oldest first; an unknown conversation has none. */
  async transcript(input: TranscriptQuery): Promise<Page<TranscriptMessage>> {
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
