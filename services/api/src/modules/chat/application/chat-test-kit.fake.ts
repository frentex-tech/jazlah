import type {
  ConversationContextPreview,
  ConversationContextRef,
  ConversationContextResolver,
} from '@common/conversation-context/conversation-context.port';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FixedClock } from '@common/time/fixed-clock.fake';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import { CountingChatSendLimit } from '../domain/fakes/counting-chat-send-limit.fake';
import { FixedChatFeatures } from '../domain/fakes/fixed-chat-features.fake';
import { FixedChatParticipants } from '../domain/fakes/fixed-chat-participants.fake';
import { InMemoryChatMedia } from '../domain/fakes/in-memory-chat-media.fake';
import { InMemoryChatMessages } from '../domain/fakes/in-memory-chat-messages.fake';
import { InMemoryConversations } from '../domain/fakes/in-memory-conversations.fake';
import { InMemoryUserBlocks } from '../domain/fakes/in-memory-user-blocks.fake';
import { RecordedChatPushQueue } from '../domain/fakes/recorded-chat-push-queue.fake';
import { RecordedChatPushSender } from '../domain/fakes/recorded-chat-push-sender.fake';
import { CHAT_SETTINGS } from '../domain/chat-settings.constants';
import { contextKey } from './context-key';
import { BlockUserUseCase } from './block-user.use-case';
import { FindModeratedConversationUseCase } from './find-moderated-conversation.use-case';
import { ReadConversationTranscriptUseCase } from './read-conversation-transcript.use-case';
import { ChatMessagePresenter } from './chat-message-presenter';
import { ConversationPresenter } from './conversation-presenter';
import { GetChatMessageUseCase } from './get-chat-message.use-case';
import { GetChatUnreadUseCase } from './get-chat-unread.use-case';
import { GetConversationUseCase } from './get-conversation.use-case';
import { ListBlocksUseCase } from './list-blocks.use-case';
import { ListChatMessagesUseCase } from './list-chat-messages.use-case';
import { ListConversationsUseCase } from './list-conversations.use-case';
import { OpenConversationUseCase } from './open-conversation.use-case';
import { ReadConversationUseCase } from './read-conversation.use-case';
import { SendChatMessageUseCase } from './send-chat-message.use-case';
import { SendChatPushUseCase } from './send-chat-push.use-case';
import { UnblockUserUseCase } from './unblock-user.use-case';

export const CHAT_NOW = new Date('2026-12-27T09:14:05.120Z');
export const BUYER = '00000000-0000-4000-8000-0000000000b1';
export const SELLER = '00000000-0000-4000-8000-0000000000e1';
export const STRANGER = '00000000-0000-4000-8000-0000000000c9';
export const LISTING = '00000000-0000-4000-8000-00000000a001';
export const REQUEST = '00000000-0000-4000-8000-00000000a002';
export const CLIENT_ID = '1d0f6a3e-8b7c-4e21-9f3a-2b4c6d8e0f12';

/** An active listing's card (chat.md §3.1). */
export const LISTING_PREVIEW: ConversationContextPreview = {
  title: 'برسيم حجازي درجة أولى',
  typeName: { ar: 'برسيم', en: 'Alfalfa' },
  quantity: 40,
  imageUrl: 'https://files.test/feed/1.webp',
  status: 'active',
  available: true,
  priceHalalasPerUnit: 3500,
  unit: 'bale',
  unitWeightKg: 20,
};

/** A recorded socket event. */
export type RecordedEmit = Readonly<{
  room: string;
  event: string;
  payload: object;
}>;

/**
 * Every chat use case on in-memory fakes and a fixed clock (unit tests only): BUYER
 * («محمد العتيبي», ar), SELLER (no name, en) and STRANGER; LISTING (SELLER's, active) and
 * REQUEST (BUYER's buy request, open; the opener is the responding seller). The resolver
 * answers NOT_FOUND-like feed errors for an unknown context; `presence.online` holds
 * the rooms with a socket; the transaction fake rolls the rows back when the work throws.
 */
export function chatTestKit(options: { withResolver?: boolean } = {}) {
  const clock = new FixedClock(CHAT_NOW);
  const now = () => clock.now();
  const conversations = new InMemoryConversations(now);
  const messages = new InMemoryChatMessages();
  const blocks = new InMemoryUserBlocks();
  const participants = new FixedChatParticipants();
  const media = new InMemoryChatMedia(now);
  const features = new FixedChatFeatures();
  const limit = new CountingChatSendLimit(CHAT_SETTINGS.messagesPerMinute);
  const pushQueue = new RecordedChatPushQueue();
  const pushSender = new RecordedChatPushSender();
  participants.people.set(BUYER, {
    userId: BUYER,
    name: 'محمد العتيبي',
    disabled: false,
    language: 'ar',
  });
  participants.people.set(SELLER, {
    userId: SELLER,
    name: null,
    disabled: false,
    language: 'en',
  });
  participants.people.set(STRANGER, {
    userId: STRANGER,
    name: 'سارة',
    disabled: false,
    language: 'ar',
  });
  const contexts = new Map<
    string,
    { owner: string; preview: ConversationContextPreview }
  >([
    [
      contextKey({ contextType: 'feed_listing', contextId: LISTING }),
      { owner: SELLER, preview: LISTING_PREVIEW },
    ],
    [
      contextKey({ contextType: 'feed_buy_request', contextId: REQUEST }),
      {
        owner: BUYER,
        preview: {
          ...LISTING_PREVIEW,
          title: null,
          imageUrl: null,
          status: 'open',
        },
      },
    ],
  ]);
  const opened: ConversationContextRef[] = [];
  /** `resolver.opened` calls: each new conversation chat created, with its initiator. */
  const created: { ref: ConversationContextRef; callerId: string }[] = [];
  const resolver: ConversationContextResolver = {
    open(ref) {
      opened.push(ref);
      const context = contexts.get(contextKey(ref));
      if (context === undefined) {
        return Promise.reject(
          new AppError(ErrorCode.CONFLICT, { details: { feed: 'not found' } }),
        );
      }
      return Promise.resolve({
        counterpartUserId: context.owner,
        preview: context.preview,
      });
    },
    opened(ref, callerId) {
      created.push({ ref, callerId });
      return Promise.resolve();
    },
    previews(refs) {
      const found = new Map<string, ConversationContextPreview>();
      for (const ref of refs) {
        const context = contexts.get(contextKey(ref));
        if (context !== undefined) found.set(contextKey(ref), context.preview);
      }
      return Promise.resolve(found);
    },
  };
  const usedResolver = options.withResolver === false ? undefined : resolver;
  const emits: RecordedEmit[] = [];
  const realtime = {
    emitTo: (room: string, event: string, payload: object) => {
      emits.push({ room, event, payload });
    },
  };
  const presence = {
    online: new Set<string>(),
    isConnected(room: string) {
      return Promise.resolve(this.online.has(room));
    },
  };
  const transactions: Pick<TransactionRunner, 'run'> = {
    async run<T>(work: () => Promise<T>): Promise<T> {
      const before = {
        conversations: conversations.rows,
        messages: messages.rows,
      };
      try {
        return await work();
      } catch (error) {
        conversations.rows = before.conversations;
        messages.rows = before.messages;
        throw error;
      }
    },
  };
  const conversationPresenter = new ConversationPresenter(
    messages,
    blocks,
    participants,
    usedResolver,
  );
  const messagePresenter = new ChatMessagePresenter(media);
  return {
    clock,
    conversations,
    messages,
    blocks,
    participants,
    media,
    features,
    limit,
    pushQueue,
    pushSender,
    contexts,
    opened,
    created,
    emits,
    presence,
    open: new OpenConversationUseCase(
      features,
      conversations,
      blocks,
      conversationPresenter,
      participants,
      usedResolver,
    ),
    list: new ListConversationsUseCase(conversations, conversationPresenter),
    get: new GetConversationUseCase(conversations, conversationPresenter),
    unread: new GetChatUnreadUseCase(messages),
    listMessages: new ListChatMessagesUseCase(
      conversations,
      messages,
      messagePresenter,
    ),
    getMessage: new GetChatMessageUseCase(
      conversations,
      messages,
      messagePresenter,
    ),
    send: new SendChatMessageUseCase(
      conversations,
      messages,
      blocks,
      participants,
      media,
      limit,
      pushQueue,
      messagePresenter,
      transactions,
      realtime,
      clock,
      usedResolver,
    ),
    read: new ReadConversationUseCase(
      conversations,
      messages,
      conversationPresenter,
      realtime,
      clock,
    ),
    block: new BlockUserUseCase(
      blocks,
      participants,
      conversations,
      realtime,
      clock,
    ),
    unblock: new UnblockUserUseCase(
      blocks,
      participants,
      conversations,
      realtime,
    ),
    listBlocks: new ListBlocksUseCase(blocks, participants),
    push: new SendChatPushUseCase(
      features,
      messages,
      conversations,
      blocks,
      participants,
      pushSender,
      presence,
    ),
    findModerated: new FindModeratedConversationUseCase(
      conversations,
      participants,
    ),
    transcript: new ReadConversationTranscriptUseCase(
      messages,
      messagePresenter,
    ),
  };
}

/** The kit's type. */
export type ChatTestKit = ReturnType<typeof chatTestKit>;

/** BUYER opens a conversation on LISTING. */
export async function openListing(kit: ChatTestKit) {
  return (
    await kit.open.execute({
      contextType: 'feed_listing',
      contextId: LISTING,
      initiatorId: BUYER,
    })
  ).conversation;
}

let clientIds = 0;

/** A text message from `userId`, with its own client id unless one is given. */
export function text(
  userId: string,
  conversationId: string,
  body: string,
  clientMessageId = `00000000-0000-4000-8000-${String(++clientIds).padStart(12, '0')}`,
) {
  return {
    userId,
    conversationId,
    clientMessageId,
    type: 'text' as const,
    body,
    mediaId: null,
  };
}

/** The error a promise rejects with. */
export async function refusal(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('expected a refusal');
}
