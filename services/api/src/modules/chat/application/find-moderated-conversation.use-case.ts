import { Inject, Injectable } from '@nestjs/common';
import {
  CHAT_PARTICIPANTS,
  type ChatParticipants,
} from '../domain/ports/chat-participants.port';
import {
  CONVERSATIONS,
  type ConversationRepository,
} from '../domain/ports/conversation.repository.port';
import type { ModeratedConversation } from './moderated-conversation.type';

/**
 * A reported conversation as moderation (#150, chat.md §9) shows it: its two participants,
 * buyer first, and its context. No visibility check: moderation checks the report first.
 */
@Injectable()
export class FindModeratedConversationUseCase {
  constructor(
    @Inject(CONVERSATIONS)
    private readonly conversations: Pick<ConversationRepository, 'findById'>,
    @Inject(CHAT_PARTICIPANTS) private readonly participants: ChatParticipants,
  ) {}

  /** The conversation with its participants (buyer first); null for none. */
  async execute(conversationId: string): Promise<ModeratedConversation | null> {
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
}
