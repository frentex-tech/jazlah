import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  CONVERSATION_CONTEXT_RESOLVER,
  type ConversationContextResolver,
} from '@common/conversation-context/conversation-context.port';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { runAfterCommit } from '@infra/database/run-after-commit';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { REALTIME_EVENTS } from '@infra/realtime/realtime.constants';
import type { Realtime } from '@infra/realtime/realtime.port';
import { REALTIME } from '@infra/realtime/realtime.token';
import { assertCanSend } from '../domain/assert-can-send';
import { CHAT_IMAGE_PURPOSE } from '../domain/chat-image-purpose.constants';
import type { ChatMessage } from '../domain/chat-message.type';
import { counterpartOf } from '../domain/counterpart-of';
import { CHAT_MEDIA, type ChatMedia } from '../domain/ports/chat-media.port';
import {
  CHAT_MESSAGES,
  type ChatMessageRepository,
} from '../domain/ports/chat-message.repository.port';
import {
  CHAT_PARTICIPANTS,
  type ChatParticipants,
} from '../domain/ports/chat-participants.port';
import {
  CHAT_PUSH_QUEUE,
  type ChatPushQueue,
} from '../domain/ports/chat-push-queue.port';
import {
  CHAT_SEND_LIMIT,
  type ChatSendLimit,
} from '../domain/ports/chat-send-limit.port';
import {
  CONVERSATIONS,
  type ConversationRepository,
} from '../domain/ports/conversation.repository.port';
import {
  USER_BLOCKS,
  type UserBlockRepository,
} from '../domain/ports/user-block.repository.port';
import { assertCanChat } from './assert-can-chat';
import { ChatMessagePresenter } from './chat-message-presenter';
import type { ChatMessageView } from './chat-message-view.type';
import { loadConversationOf } from './load-conversation-of';
import { readPreviews } from './read-previews';
import type { SendChatMessageCommand } from './send-chat-message-command.type';
import { toChatMessagePayload } from './to-chat-message-payload';
import { userRoom } from './user-room';

/** VALIDATION_FAILED on `mediaId`: not the sender's ready `chat.image`, or another message's. */
const BAD_MEDIA = () =>
  new AppError(ErrorCode.VALIDATION_FAILED, {
    details: [{ field: 'mediaId', constraints: ['isUnusedChatImage'] }],
  });

/**
 * A participant sends a text or image (chat.md §5.7), REST only. Checked in this order:
 * participant (NOT_FOUND); the sender's stored message with this `clientMessageId`,
 * answered as is (a retry after a block, an expiry or a burst still gets 200, with no
 * event, push or count); `assertCanChat`; USER_BLOCKED; CONVERSATION_READ_ONLY
 * (`counterpart_deactivated`, then `context_unavailable`); the rate limit; the image.
 * Written in one transaction under the conversation's row lock, `createdAt` set after the
 * lock and strictly after the previous message (+1 ms on a tie or a clock going back), so commit order is sort order; a parallel
 * repeat of the same client id is answered with the stored message. After the commit:
 * `chat.message` to both participants (each with its `sentByMe`) and the push job.
 */
@Injectable()
export class SendChatMessageUseCase {
  constructor(
    @Inject(CONVERSATIONS)
    private readonly conversations: Pick<
      ConversationRepository,
      'findById' | 'lockForWrite' | 'touch'
    >,
    @Inject(CHAT_MESSAGES)
    private readonly messages: Pick<
      ChatMessageRepository,
      'findByClientId' | 'isMediaUsed' | 'insert'
    >,
    @Inject(USER_BLOCKS)
    private readonly blocks: Pick<UserBlockRepository, 'directions'>,
    @Inject(CHAT_PARTICIPANTS)
    private readonly participants: ChatParticipants,
    @Inject(CHAT_MEDIA)
    private readonly media: Pick<ChatMedia, 'findFile'>,
    @Inject(CHAT_SEND_LIMIT) private readonly limit: ChatSendLimit,
    @Inject(CHAT_PUSH_QUEUE) private readonly pushes: ChatPushQueue,
    @Inject(ChatMessagePresenter)
    private readonly presenter: Pick<ChatMessagePresenter, 'present'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(REALTIME) private readonly realtime: Pick<Realtime, 'emitTo'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Optional()
    @Inject(CONVERSATION_CONTEXT_RESOLVER)
    private readonly resolver:
      Pick<ConversationContextResolver, 'previews'> | undefined,
  ) {}

  async execute(command: SendChatMessageCommand): Promise<ChatMessageView> {
    const { userId, conversationId, clientMessageId } = command;
    const conversation = await loadConversationOf(
      this.conversations,
      conversationId,
      userId,
    );
    const stored = () =>
      this.messages.findByClientId(conversationId, userId, clientMessageId);
    const repeat = await stored();
    if (repeat !== null) return this.view(repeat);

    await assertCanChat(this.participants, userId);
    const otherId = counterpartOf(conversation, userId);
    const [blocks, people, previews] = await Promise.all([
      this.blocks.directions(userId, [otherId]),
      this.participants.describe([otherId]),
      readPreviews(this.resolver, [conversation]),
    ]);
    const other = people.get(otherId);
    assertCanSend(
      blocks.get(otherId) ?? { blockedByMe: false, blockedMe: false },
      other === undefined || other.disabled,
      previews.get(conversationId)?.available ?? false,
    );
    await this.limit.consume(userId);
    if (command.type === 'image') await this.assertImage(command);

    let written: ChatMessage;
    try {
      written = await this.transactions.run(async () => {
        const locked = await this.conversations.lockForWrite(conversationId);
        if (locked === null) throw new AppError(ErrorCode.NOT_FOUND);
        // Under the lock a parallel repeat has committed or not started: read it again.
        const raced = await stored();
        if (raced !== null) return raced;
        const now = this.clock.now();
        // Strictly after the previous message: a tie would sort by the random id, and `?after=` could skip it.
        const createdAt =
          locked.lastMessageAt !== null && now <= locked.lastMessageAt
            ? new Date(locked.lastMessageAt.getTime() + 1)
            : now;
        const message = await this.messages.insert({
          conversationId,
          senderId: userId,
          clientMessageId,
          type: command.type,
          body: command.body,
          mediaId: command.type === 'image' ? command.mediaId : null,
          createdAt,
        });
        await this.conversations.touch(conversationId, createdAt);
        runAfterCommit(() => this.announce(otherId, message));
        return message;
      });
    } catch (error) {
      // A parallel repeat that won the unique key: answer its message, announced by it.
      const raced = await stored();
      if (raced === null) throw error;
      written = raced;
    }
    return this.view(written);
  }

  private async assertImage(command: SendChatMessageCommand): Promise<void> {
    const file =
      command.mediaId === null
        ? null
        : await this.media.findFile(command.mediaId);
    if (
      file === null ||
      file.ownerId !== command.userId ||
      file.purpose !== CHAT_IMAGE_PURPOSE ||
      !file.isReady ||
      (await this.messages.isMediaUsed(file.id))
    ) {
      throw BAD_MEDIA();
    }
  }

  private async view(message: ChatMessage): Promise<ChatMessageView> {
    const [view] = await this.presenter.present([message]);
    return view;
  }

  private async announce(otherId: string, message: ChatMessage): Promise<void> {
    const view = await this.view(message);
    for (const userId of [message.senderId, otherId]) {
      this.realtime.emitTo(userRoom(userId), REALTIME_EVENTS.chatMessage, {
        conversationId: message.conversationId,
        message: toChatMessagePayload(view, userId),
      });
    }
    await this.pushes.enqueue(message.id);
  }
}
