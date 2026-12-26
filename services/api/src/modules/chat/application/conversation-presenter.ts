import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  CONVERSATION_CONTEXT_RESOLVER,
  type ConversationContextResolver,
} from '@common/conversation-context/conversation-context.port';
import type { Conversation } from '../domain/conversation.type';
import { counterpartOf } from '../domain/counterpart-of';
import {
  CHAT_MESSAGES,
  type ChatMessageRepository,
} from '../domain/ports/chat-message.repository.port';
import {
  CHAT_PARTICIPANTS,
  type ChatParticipants,
} from '../domain/ports/chat-participants.port';
import {
  USER_BLOCKS,
  type UserBlockRepository,
} from '../domain/ports/user-block.repository.port';
import { readOnlyReasonOf } from '../domain/read-only-reason-of';
import { roleOf } from '../domain/role-of';
import type { ConversationView } from './conversation-view.type';
import { readPreviews } from './read-previews';

/**
 * Conversations as one participant sees them (chat.md §3.1), a page at a time: one call
 * each for the context cards, the message summaries, the blocks and the counterparts. A
 * counterpart with no account any more counts as deactivated.
 */
@Injectable()
export class ConversationPresenter {
  constructor(
    @Inject(CHAT_MESSAGES)
    private readonly messages: Pick<ChatMessageRepository, 'summaries'>,
    @Inject(USER_BLOCKS)
    private readonly blocks: Pick<UserBlockRepository, 'directions'>,
    @Inject(CHAT_PARTICIPANTS)
    private readonly participants: ChatParticipants,
    @Optional()
    @Inject(CONVERSATION_CONTEXT_RESOLVER)
    private readonly resolver:
      Pick<ConversationContextResolver, 'previews'> | undefined,
  ) {}

  async present(
    viewerId: string,
    conversations: readonly Conversation[],
  ): Promise<ConversationView[]> {
    if (conversations.length === 0) return [];
    const others = [
      ...new Set(conversations.map((c) => counterpartOf(c, viewerId))),
    ];
    const [previews, summaries, blocks, people, viewerBanned] =
      await Promise.all([
        readPreviews(this.resolver, conversations),
        this.messages.summaries(
          conversations.map((c) => c.id),
          viewerId,
        ),
        this.blocks.directions(viewerId, others),
        this.participants.describe(others),
        this.participants.isFeedBanned(viewerId),
      ]);
    return conversations.map((conversation) => {
      const otherId = counterpartOf(conversation, viewerId);
      const person = people.get(otherId);
      const preview = previews.get(conversation.id)!;
      const block = blocks.get(otherId) ?? {
        blockedByMe: false,
        blockedMe: false,
      };
      return {
        viewerId,
        conversation,
        context: {
          type: conversation.contextType,
          id: conversation.contextId,
          ...preview,
        },
        myRole: roleOf(conversation, viewerId) ?? 'buyer',
        counterpart: { userId: otherId, name: person?.name ?? null },
        summary: summaries.get(conversation.id) ?? {
          lastMessage: null,
          unreadCount: 0,
          counterpartReadUpToMessageId: null,
        },
        block,
        readOnlyReason: readOnlyReasonOf(
          block,
          person === undefined || person.disabled,
          preview.available,
          viewerBanned,
        ),
      };
    });
  }
}
