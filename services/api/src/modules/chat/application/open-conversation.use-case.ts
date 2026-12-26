import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  CONVERSATION_CONTEXT_RESOLVER,
  type ConversationContextResolver,
} from '@common/conversation-context/conversation-context.port';
import type { OpenConversationInput } from '@common/conversation-context/conversation-opener.port';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { assertNotBlocked } from '../domain/assert-not-blocked';
import {
  CHAT_PARTICIPANTS,
  type ChatParticipants,
} from '../domain/ports/chat-participants.port';
import type { Conversation } from '../domain/conversation.type';
import { initiatorRoleOf } from '../domain/initiator-role-of';
import {
  CHAT_FEATURES,
  type ChatFeatures,
} from '../domain/ports/chat-features.port';
import {
  CONVERSATIONS,
  type ConversationRepository,
} from '../domain/ports/conversation.repository.port';
import {
  USER_BLOCKS,
  type UserBlockRepository,
} from '../domain/ports/user-block.repository.port';
import { assertCanChat } from './assert-can-chat';
import { ConversationPresenter } from './conversation-presenter';
import type { ConversationView } from './conversation-view.type';

/**
 * Opens a conversation about a feed listing or buy request, or returns the one there
 * (chat.md §5.1, D2: idempotent, 200 every time). Checked in order: FEATURE_DISABLED
 * (`chat`, then `feed`); the initiator's existing conversation on the context (as the
 * listing's buyer, or the request's responding seller, D1) is returned without the open
 * rules; otherwise `assertCanChat`, `resolver.open` (its feed errors pass through
 * unchanged; NOT_FOUND only when no resolver is provided), CONVERSATION_SELF,
 * USER_BLOCKED (`details.blockedBy`), then the insert and `resolver.opened` (feed records a
 * buy request's response there). A parallel open of the same pair hits the unique key and
 * reads the winner's row; only the winner calls `opened`.
 */
@Injectable()
export class OpenConversationUseCase {
  constructor(
    @Inject(CHAT_FEATURES) private readonly features: ChatFeatures,
    @Inject(CONVERSATIONS)
    private readonly conversations: Pick<
      ConversationRepository,
      'findOnContext' | 'create'
    >,
    @Inject(USER_BLOCKS)
    private readonly blocks: Pick<UserBlockRepository, 'directions'>,
    @Inject(ConversationPresenter)
    private readonly presenter: Pick<ConversationPresenter, 'present'>,
    @Inject(CHAT_PARTICIPANTS)
    private readonly participants: Pick<ChatParticipants, 'isFeedBanned'>,
    @Optional()
    @Inject(CONVERSATION_CONTEXT_RESOLVER)
    private readonly resolver:
      Pick<ConversationContextResolver, 'open' | 'opened'> | undefined,
  ) {}

  async execute(input: OpenConversationInput): Promise<ConversationView> {
    const { contextType, contextId, initiatorId } = input;
    for (const feature of ['chat', 'feed'] as const) {
      if (!(await this.features.isEnabled(feature))) {
        throw new AppError(ErrorCode.FEATURE_DISABLED, {
          details: { feature },
        });
      }
    }
    const role = initiatorRoleOf(contextType);
    const find = () =>
      this.conversations.findOnContext(
        contextType,
        contextId,
        role,
        initiatorId,
      );
    const existing = await find();
    if (existing !== null) return this.view(initiatorId, existing);
    // After the existing one: a banned user can still read their chats (moderation.md §5.5).
    await assertCanChat(this.participants, initiatorId);
    if (this.resolver === undefined) throw new AppError(ErrorCode.NOT_FOUND);
    const { counterpartUserId } = await this.resolver.open(
      { contextType, contextId },
      initiatorId,
    );
    if (counterpartUserId === initiatorId) {
      throw new AppError(ErrorCode.CONVERSATION_SELF);
    }
    const block = (
      await this.blocks.directions(initiatorId, [counterpartUserId])
    ).get(counterpartUserId);
    if (block !== undefined) assertNotBlocked(block);
    const inserted = await this.conversations.create({
      contextType,
      contextId,
      buyerId: role === 'buyer' ? initiatorId : counterpartUserId,
      sellerId: role === 'seller' ? initiatorId : counterpartUserId,
    });
    if (inserted !== null) {
      await this.resolver.opened?.(
        { contextType, contextId },
        initiatorId,
        inserted.id,
      );
    }
    const created = inserted ?? (await find());
    if (created === null) {
      throw new AppError(ErrorCode.INTERNAL_ERROR, {
        cause: new Error('the conversation lost to a parallel open is missing'),
      });
    }
    return this.view(initiatorId, created);
  }

  private async view(
    userId: string,
    conversation: Conversation,
  ): Promise<ConversationView> {
    const [view] = await this.presenter.present(userId, [conversation]);
    return view;
  }
}
