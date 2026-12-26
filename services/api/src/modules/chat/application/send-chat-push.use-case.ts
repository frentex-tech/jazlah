import { Inject, Injectable, Optional } from '@nestjs/common';
import type { RealtimePresence } from '@infra/realtime/realtime-presence.port';
import { REALTIME_PRESENCE } from '@infra/realtime/realtime-presence.token';
import { chatPushContentOf } from '../domain/chat-push-content-of';
import { counterpartOf } from '../domain/counterpart-of';
import {
  CHAT_FEATURES,
  type ChatFeatures,
} from '../domain/ports/chat-features.port';
import {
  CHAT_MESSAGES,
  type ChatMessageRepository,
} from '../domain/ports/chat-message.repository.port';
import {
  CHAT_PARTICIPANTS,
  type ChatParticipants,
} from '../domain/ports/chat-participants.port';
import {
  CHAT_PUSH_SENDER,
  type ChatPushSender,
} from '../domain/ports/chat-push-sender.port';
import {
  CONVERSATIONS,
  type ConversationRepository,
} from '../domain/ports/conversation.repository.port';
import {
  USER_BLOCKS,
  type UserBlockRepository,
} from '../domain/ports/user-block.repository.port';
import { userRoom } from './user-room';

/**
 * The push of a new message (chat.md §10), from the chat push job. Skipped while `chat` is
 * off, while the pair is blocked, and while the recipient has an open socket on any
 * replica (no presence provider counts as offline); otherwise sent to the recipient's
 * devices in their language. A retried job may push again: a duplicate stacks under the
 * same thread, which beats a lost push.
 */
@Injectable()
export class SendChatPushUseCase {
  constructor(
    @Inject(CHAT_FEATURES) private readonly features: ChatFeatures,
    @Inject(CHAT_MESSAGES)
    private readonly messages: Pick<ChatMessageRepository, 'findById'>,
    @Inject(CONVERSATIONS)
    private readonly conversations: Pick<ConversationRepository, 'findById'>,
    @Inject(USER_BLOCKS)
    private readonly blocks: Pick<UserBlockRepository, 'directions'>,
    @Inject(CHAT_PARTICIPANTS) private readonly participants: ChatParticipants,
    @Inject(CHAT_PUSH_SENDER) private readonly sender: ChatPushSender,
    @Optional()
    @Inject(REALTIME_PRESENCE)
    private readonly presence: RealtimePresence | undefined,
  ) {}

  async execute(messageId: string, signal: AbortSignal): Promise<void> {
    if (!(await this.features.isEnabled('chat'))) return;
    const message = await this.messages.findById(messageId);
    if (message === null) return;
    const conversation = await this.conversations.findById(
      message.conversationId,
    );
    if (conversation === null) return;
    const recipientId = counterpartOf(conversation, message.senderId);
    const block = (
      await this.blocks.directions(message.senderId, [recipientId])
    ).get(recipientId);
    if (block?.blockedByMe === true || block?.blockedMe === true) return;
    if ((await this.presence?.isConnected(userRoom(recipientId))) === true) {
      return;
    }
    const destinations = await this.sender.tokensOf(recipientId);
    if (destinations.length === 0) return;
    const people = await this.participants.describe([
      message.senderId,
      recipientId,
    ]);
    const content = chatPushContentOf(
      message,
      people.get(message.senderId)?.name ?? null,
      people.get(recipientId)?.language ?? 'ar',
    );
    await this.sender.send(
      {
        messageId,
        conversationId: conversation.id,
        destinations,
        ...content,
      },
      signal,
    );
  }
}
