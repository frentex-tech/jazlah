import { Global, Module } from '@nestjs/common';
import { CONVERSATION_COUNT_READER } from '@common/conversation-context/conversation-count-reader.port';
import { CONVERSATION_OPENER } from '@common/conversation-context/conversation-opener.port';
import { USER_BLOCK_READER } from '@common/conversation-context/user-block-reader.port';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { PushModule } from '@integrations/push';
import { provideWorkers } from '@infra/queue/provide-workers';
import { QueueRegistrationModule } from '@infra/queue/queue-registration.module';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { RateLimitModule } from '@infra/rate-limit/rate-limit.module';
import { CustomersModule } from '@modules/customers';
import { MediaModule } from '@modules/media';
import { NotificationsModule } from '@modules/notifications';
import { SettingsModule } from '@modules/settings';
import { UsersModule } from '@modules/users';
import { ChatConversationOpener } from './api/chat-conversation-opener';
import { CustomerChatController } from './api/controllers/customer.controller';
import { BlockUserUseCase } from './application/block-user.use-case';
import { ChatMessagePresenter } from './application/chat-message-presenter';
import { ConversationPresenter } from './application/conversation-presenter';
import { GetChatMessageUseCase } from './application/get-chat-message.use-case';
import { GetChatUnreadUseCase } from './application/get-chat-unread.use-case';
import { GetConversationUseCase } from './application/get-conversation.use-case';
import { ListBlocksUseCase } from './application/list-blocks.use-case';
import { ListChatMessagesUseCase } from './application/list-chat-messages.use-case';
import { ListConversationsUseCase } from './application/list-conversations.use-case';
import { OpenConversationUseCase } from './application/open-conversation.use-case';
import { FindModeratedConversationUseCase } from './application/find-moderated-conversation.use-case';
import { ReadConversationTranscriptUseCase } from './application/read-conversation-transcript.use-case';
import { ReadConversationUseCase } from './application/read-conversation.use-case';
import { SendChatMessageUseCase } from './application/send-chat-message.use-case';
import { SendChatPushUseCase } from './application/send-chat-push.use-case';
import { UnblockUserUseCase } from './application/unblock-user.use-case';
import { ChatPushProcessor } from './chat-push.processor';
import { CHAT_FEATURES } from './domain/ports/chat-features.port';
import { CHAT_MEDIA } from './domain/ports/chat-media.port';
import { CHAT_MESSAGES } from './domain/ports/chat-message.repository.port';
import { CHAT_PARTICIPANTS } from './domain/ports/chat-participants.port';
import { CHAT_PUSH_QUEUE } from './domain/ports/chat-push-queue.port';
import { CHAT_PUSH_SENDER } from './domain/ports/chat-push-sender.port';
import { CHAT_SEND_LIMIT } from './domain/ports/chat-send-limit.port';
import { CONVERSATIONS } from './domain/ports/conversation.repository.port';
import { USER_BLOCKS } from './domain/ports/user-block.repository.port';
import { MediaServiceChatMedia } from './infrastructure/media-service-chat-media';
import { PrismaChatMessageRepository } from './infrastructure/prisma-chat-message.repository';
import { PrismaConversationCountReader } from './infrastructure/prisma-conversation-count-reader';
import { PrismaConversationRepository } from './infrastructure/prisma-conversation.repository';
import { PrismaUserBlockRepository } from './infrastructure/prisma-user-block.repository';
import { PushServiceChatPushSender } from './infrastructure/push-service-chat-push-sender';
import { QueueChatPushQueue } from './infrastructure/queue-chat-push-queue';
import { RateLimitedChatSends } from './infrastructure/rate-limited-chat-sends';
import { RepositoryUserBlockReader } from './infrastructure/repository-user-block-reader';
import { SettingsChatFeatures } from './infrastructure/settings-chat-features';
import { UsersChatParticipants } from './infrastructure/users-chat-participants';

/**
 * Chat (CHT-API-1, contract `docs/contracts/v11-part4/chat.md`), four layers: 1:1
 * conversations between a feed buyer and seller, their messages (sent over REST only;
 * the realtime port pushes `chat.*` to each participant's `user:{id}` room), reads and
 * blocks; a push per message to a recipient with no open socket (queue `chat-push`).
 * Behind the `chat` flag. Feed is reached only through the optional
 * CONVERSATION_CONTEXT_RESOLVER. Global so feed injects USER_BLOCK_READER,
 * CONVERSATION_COUNT_READER and CONVERSATION_OPENER without importing chat, and
 * moderation gets FindModeratedConversationUseCase and ReadConversationTranscriptUseCase.
 */
@Global()
@Module({
  imports: [
    CustomersModule,
    MediaModule,
    NotificationsModule,
    PushModule,
    RateLimitModule,
    SettingsModule,
    UsersModule,
    QueueRegistrationModule.register({ name: QUEUE_NAMES.chatPush }),
  ],
  controllers: [CustomerChatController],
  providers: [
    ConversationPresenter,
    ChatMessagePresenter,
    OpenConversationUseCase,
    ListConversationsUseCase,
    GetConversationUseCase,
    GetChatUnreadUseCase,
    ListChatMessagesUseCase,
    GetChatMessageUseCase,
    SendChatMessageUseCase,
    ReadConversationUseCase,
    BlockUserUseCase,
    UnblockUserUseCase,
    ListBlocksUseCase,
    SendChatPushUseCase,
    FindModeratedConversationUseCase,
    ReadConversationTranscriptUseCase,
    { provide: CONVERSATIONS, useClass: PrismaConversationRepository },
    { provide: CHAT_MESSAGES, useClass: PrismaChatMessageRepository },
    { provide: USER_BLOCKS, useClass: PrismaUserBlockRepository },
    { provide: CHAT_PARTICIPANTS, useClass: UsersChatParticipants },
    { provide: CHAT_MEDIA, useClass: MediaServiceChatMedia },
    { provide: CHAT_FEATURES, useClass: SettingsChatFeatures },
    { provide: CHAT_SEND_LIMIT, useClass: RateLimitedChatSends },
    { provide: CHAT_PUSH_QUEUE, useClass: QueueChatPushQueue },
    { provide: CHAT_PUSH_SENDER, useClass: PushServiceChatPushSender },
    { provide: USER_BLOCK_READER, useClass: RepositoryUserBlockReader },
    {
      provide: CONVERSATION_COUNT_READER,
      useClass: PrismaConversationCountReader,
    },
    { provide: CONVERSATION_OPENER, useClass: ChatConversationOpener },
    { provide: CLOCK, useClass: SystemClock },
    ...provideWorkers(ChatPushProcessor),
  ],
  exports: [
    USER_BLOCK_READER,
    CONVERSATION_COUNT_READER,
    CONVERSATION_OPENER,
    OpenConversationUseCase,
    FindModeratedConversationUseCase,
    ReadConversationTranscriptUseCase,
  ],
})
export class ChatModule {}
