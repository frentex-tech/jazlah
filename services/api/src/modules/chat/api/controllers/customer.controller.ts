import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { CUSTOMER_AUTH_ERRORS } from '@common/decorators/customer-auth-errors.constants';
import { IdParamDto } from '@common/dto/id-param.dto';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { encodePageCursor } from '@common/pagination/encode-page-cursor';
import { PAGE_SIZE } from '@common/pagination/page-size.constants';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { BlockUserUseCase } from '../../application/block-user.use-case';
import { GetChatMessageUseCase } from '../../application/get-chat-message.use-case';
import { GetChatUnreadUseCase } from '../../application/get-chat-unread.use-case';
import { GetConversationUseCase } from '../../application/get-conversation.use-case';
import { ListBlocksUseCase } from '../../application/list-blocks.use-case';
import { ListChatMessagesUseCase } from '../../application/list-chat-messages.use-case';
import { ListConversationsUseCase } from '../../application/list-conversations.use-case';
import { OpenConversationUseCase } from '../../application/open-conversation.use-case';
import { ReadConversationUseCase } from '../../application/read-conversation.use-case';
import { SendChatMessageUseCase } from '../../application/send-chat-message.use-case';
import { toChatMessagePayload } from '../../application/to-chat-message-payload';
import { UnblockUserUseCase } from '../../application/unblock-user.use-case';
import { ChatMessagePageResponseDto } from '../dto/chat-message-page-response.dto';
import { ChatMessageResponseDto } from '../dto/chat-message-response.dto';
import { ChatUnreadResponseDto } from '../dto/chat-unread-response.dto';
import { ConversationPageResponseDto } from '../dto/conversation-page-response.dto';
import { ConversationResponseDto } from '../dto/conversation-response.dto';
import { ListChatMessagesQueryDto } from '../dto/list-chat-messages-query.dto';
import { ListConversationsQueryDto } from '../dto/list-conversations-query.dto';
import { MessageParamDto } from '../dto/message-param.dto';
import { OpenConversationDto } from '../dto/open-conversation.dto';
import { ReadConversationDto } from '../dto/read-conversation.dto';
import { SendChatMessageDto } from '../dto/send-chat-message.dto';
import { UserBlockPageResponseDto } from '../dto/user-block-page-response.dto';
import { UserBlockResponseDto } from '../dto/user-block-response.dto';
import { toConversationResponse } from '../to-conversation-response';
import { toUserBlockResponse } from '../to-user-block-response';

/** The errors of every route here: the flag, the database, the customer token. */
const BASE_ERRORS = [
  ErrorCode.FEATURE_DISABLED,
  ErrorCode.SERVICE_UNAVAILABLE,
  ...CUSTOMER_AUTH_ERRORS,
] as const;

/**
 * The customer's chat (CHT-API-1, contract `docs/contracts/v11-part4/chat.md` §5, §7):
 * conversations with a feed buyer or seller, their messages (sent over REST only; the
 * socket only pushes), reading, and blocking users. Only participants see a conversation
 * (NOT_FOUND otherwise). Behind the `chat` flag; opening also needs `feed`.
 */
@ApiTags(API_TAGS.customerChat.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('chat')
@Controller('customer')
export class CustomerChatController {
  constructor(
    private readonly openConversation: OpenConversationUseCase,
    private readonly listConversations: ListConversationsUseCase,
    private readonly getConversation: GetConversationUseCase,
    private readonly getUnread: GetChatUnreadUseCase,
    private readonly listMessages: ListChatMessagesUseCase,
    private readonly getMessage: GetChatMessageUseCase,
    private readonly sendMessage: SendChatMessageUseCase,
    private readonly readConversation: ReadConversationUseCase,
    private readonly blockUser: BlockUserUseCase,
    private readonly unblockUser: UnblockUserUseCase,
    private readonly listBlocks: ListBlocksUseCase,
  ) {}

  @Post('conversations')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerOpenConversation',
    summary: 'Open a conversation',
    description:
      'Customer app, «تواصل مع البائع» on a listing (the caller is the buyer); feed’s respond opens buy-request conversations the same way (the caller is the responding seller). Idempotent: the caller’s existing conversation on that context is answered (200) without the open rules, even after the listing expired. A new one: FEATURE_DISABLED (`chat`, then `feed`, `details.feature`); feed’s own errors from its context check pass through unchanged — 404 FEED_LISTING_NOT_FOUND / FEED_BUY_REQUEST_NOT_FOUND for an unknown listing or request, 409 FEED_LISTING_NOT_AVAILABLE, 409 FEED_BUY_REQUEST_CLOSED, 403 FEED_SELLER_REQUIRED (feed.md); CONVERSATION_SELF on the caller’s own listing or request; USER_BLOCKED (`details.blockedBy`: `me` | `them`). NOT_FOUND only while the feed module is not deployed; 403 FEED_BANNED for a banned caller opening a new conversation (an existing one is still returned). A new conversation shows in neither list until its first message.',
  })
  @ApiOkResponse({
    type: ConversationResponseDto,
    description: 'The conversation.',
  })
  @ApiErrorResponses(
    ErrorCode.FEED_BANNED,
    ErrorCode.FEED_LISTING_NOT_FOUND,
    ErrorCode.FEED_BUY_REQUEST_NOT_FOUND,
    ErrorCode.FEED_LISTING_NOT_AVAILABLE,
    ErrorCode.FEED_BUY_REQUEST_CLOSED,
    ErrorCode.FEED_SELLER_REQUIRED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.CONVERSATION_SELF,
    ErrorCode.USER_BLOCKED,
    ...BASE_ERRORS,
  )
  async open(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: OpenConversationDto,
  ): Promise<ConversationResponseDto> {
    return toConversationResponse(
      await this.openConversation.execute({
        contextType: body.contextType,
        contextId: body.contextId,
        initiatorId: user.userId,
      }),
    );
  }

  @Get('conversations')
  @ApiOperation({
    operationId: 'customerListConversations',
    summary: 'My conversations',
    description:
      'Customer app, «المحادثات»: the caller’s conversations with at least one message, newest `lastMessageAt` first, as buyer and as seller; blocked and read-only ones stay listed. Re-read after every socket (re)connect. With `contextType` and `contextId` (#998): only the caller’s conversations on that listing or buy request, empty ones included, newest `createdAt` first (find the conversation a seller opened before any message).',
  })
  @ApiOkResponse({
    type: ConversationPageResponseDto,
    description: 'A page of conversations.',
  })
  @ApiErrorResponses(ErrorCode.VALIDATION_FAILED, ...BASE_ERRORS)
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListConversationsQueryDto,
  ): Promise<ConversationPageResponseDto> {
    const { contextType, contextId } = query;
    const page = await this.listConversations.execute(
      user.userId,
      toPageRequest(query),
      contextType === undefined || contextId === undefined
        ? undefined
        : { contextType, contextId },
    );
    return {
      items: page.items.map(toConversationResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('chat/unread')
  @ApiOperation({
    operationId: 'customerGetChatUnread',
    summary: 'Unread chat counts',
    description:
      'Customer app, the chat tab badge: conversations with unread messages and how many messages. Re-read after every socket (re)connect.',
  })
  @ApiOkResponse({ type: ChatUnreadResponseDto, description: 'The counts.' })
  @ApiErrorResponses(...BASE_ERRORS)
  async unread(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ChatUnreadResponseDto> {
    return this.getUnread.execute(user.userId);
  }

  @Get('conversations/:id')
  @ApiOperation({
    operationId: 'customerGetConversation',
    summary: 'A conversation',
    description:
      'Customer app, the chat screen header and composer state (`canSend`, `readOnlyReason`), the read ticks (`counterpartReadUpToMessageId`); re-read on `chat.conversation`. NOT_FOUND unless the caller is a participant.',
  })
  @ApiOkResponse({
    type: ConversationResponseDto,
    description: 'The conversation.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ...BASE_ERRORS,
  )
  async detail(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<ConversationResponseDto> {
    return toConversationResponse(
      await this.getConversation.execute(user.userId, params.id),
    );
  }

  @Get('conversations/:id/messages')
  @ApiOperation({
    operationId: 'customerListChatMessages',
    summary: 'A conversation’s messages',
    description:
      'Customer app, the chat screen. Back-scroll (`cursor`, `limit`): newest first, the first page is the latest. Resync (`after`, `limit`): strictly after that message, oldest first, `nextCursor` null; repeat with the last id while a page is full. `cursor` with `after`, or an `after` not in this conversation: VALIDATION_FAILED on `after`. NOT_FOUND unless a participant. Image URLs are signed for each read.',
  })
  @ApiOkResponse({
    type: ChatMessagePageResponseDto,
    description: 'A page of messages.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ...BASE_ERRORS,
  )
  async messages(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Query() query: ListChatMessagesQueryDto,
  ): Promise<ChatMessagePageResponseDto> {
    if (query.after !== undefined && query.cursor !== undefined) {
      throw new AppError(ErrorCode.VALIDATION_FAILED, {
        details: [{ field: 'after', constraints: ['notWithCursor'] }],
      });
    }
    const page = await this.listMessages.execute(
      user.userId,
      params.id,
      query.after === undefined
        ? { mode: 'back', page: toPageRequest(query) }
        : {
            mode: 'after',
            after: query.after,
            limit: query.limit ?? PAGE_SIZE.default,
          },
    );
    return {
      items: page.items.map((view) => toChatMessagePayload(view, user.userId)),
      nextCursor:
        page.nextCursor === null ? null : encodePageCursor(page.nextCursor),
    };
  }

  @Get('conversations/:id/messages/:messageId')
  @ApiOperation({
    operationId: 'customerGetChatMessage',
    summary: 'One message',
    description:
      'Customer app: one message with a freshly signed image URL, read when `image.expiresAt` passed or the image load failed with 403. NOT_FOUND unless a participant and the message is in this conversation.',
  })
  @ApiOkResponse({ type: ChatMessageResponseDto, description: 'The message.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ...BASE_ERRORS,
  )
  async message(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: MessageParamDto,
  ): Promise<ChatMessageResponseDto> {
    return toChatMessagePayload(
      await this.getMessage.execute(user.userId, params.id, params.messageId),
      user.userId,
    );
  }

  @Post('conversations/:id/messages')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerSendChatMessage',
    summary: 'Send a message',
    description:
      'Customer app, the composer and the outbox: a text, or an image uploaded first as `chat.image` (`POST /v1/customer/media/uploads`, upload, confirm). Idempotent on `clientMessageId`: a stored one answers 200 as stored, before every other check, so an outbox retry after a block, an expiry or a burst still succeeds. Then in order: USER_BLOCKED (`details.blockedBy`), CONVERSATION_READ_ONLY (`details.reason`: `counterpart_deactivated` | `context_unavailable`), RATE_LIMITED past 30 messages in 60 s across conversations (Retry-After), VALIDATION_FAILED on `mediaId`. Both participants get `chat.message`; an offline recipient gets a push. NOT_FOUND unless a participant.',
  })
  @ApiOkResponse({
    type: ChatMessageResponseDto,
    description: 'The stored message.',
  })
  @ApiErrorResponses(
    ErrorCode.FEED_BANNED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.USER_BLOCKED,
    ErrorCode.CONVERSATION_READ_ONLY,
    ErrorCode.RATE_LIMITED,
    ErrorCode.TRANSACTION_CONFLICT,
    ...BASE_ERRORS,
  )
  async send(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: SendChatMessageDto,
  ): Promise<ChatMessageResponseDto> {
    return toChatMessagePayload(
      await this.sendMessage.execute({
        userId: user.userId,
        conversationId: params.id,
        clientMessageId: body.clientMessageId,
        type: body.type,
        body: body.body ?? null,
        mediaId: body.type === 'image' ? (body.mediaId ?? null) : null,
      }),
      user.userId,
    );
  }

  @Post('conversations/:id/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerReadConversation',
    summary: 'Mark messages read',
    description:
      'Customer app, while the chat screen shows the newest message: every message of the other user up to and including `upToMessageId` becomes read. Idempotent; allowed read-only or blocked. When something changed both participants get `chat.read`. `upToMessageId` not in this conversation: VALIDATION_FAILED. NOT_FOUND unless a participant.',
  })
  @ApiOkResponse({
    type: ConversationResponseDto,
    description: 'The conversation.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ...BASE_ERRORS,
  )
  async read(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: ReadConversationDto,
  ): Promise<ConversationResponseDto> {
    return toConversationResponse(
      await this.readConversation.execute(
        user.userId,
        params.id,
        body.upToMessageId,
      ),
    );
  }

  @Post('users/:id/block')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerBlockUser',
    summary: 'Block a user',
    description:
      'Customer app, «حظر» in the chat menu: neither side can open or send to the other, for every context; the history stays readable and the conversations stay listed. Idempotent: a repeat answers the first `blockedAt`. Both get `chat.conversation` for each conversation of the pair. CONVERSATION_SELF for oneself, NOT_FOUND for an unknown user.',
  })
  @ApiOkResponse({ type: UserBlockResponseDto, description: 'The block.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.CONVERSATION_SELF,
    ...BASE_ERRORS,
  )
  async block(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<UserBlockResponseDto> {
    return toUserBlockResponse(
      await this.blockUser.execute(user.userId, params.id),
    );
  }

  @Post('users/:id/unblock')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerUnblockUser',
    summary: 'Unblock a user',
    description:
      'Customer app, «إلغاء الحظر»: removes the caller’s block only; if the other user also blocked the caller, the pair stays blocked (`blockedMe: true`). Idempotent. Both get `chat.conversation` when something changed. CONVERSATION_SELF for oneself, NOT_FOUND for an unknown user.',
  })
  @ApiOkResponse({
    type: UserBlockResponseDto,
    description: 'The block, now `blocked: false`.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.CONVERSATION_SELF,
    ...BASE_ERRORS,
  )
  async unblock(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<UserBlockResponseDto> {
    return toUserBlockResponse(
      await this.unblockUser.execute(user.userId, params.id),
    );
  }

  @Get('blocks')
  @ApiOperation({
    operationId: 'customerListBlocks',
    summary: 'Users I blocked',
    description:
      'Customer app, «المستخدمون المحظورون»: the users the caller blocked, newest first.',
  })
  @ApiOkResponse({
    type: UserBlockPageResponseDto,
    description: 'A page of blocks.',
  })
  @ApiErrorResponses(ErrorCode.VALIDATION_FAILED, ...BASE_ERRORS)
  async blocks(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PageQueryDto,
  ): Promise<UserBlockPageResponseDto> {
    const page = await this.listBlocks.execute(
      user.userId,
      toPageRequest(query),
    );
    return {
      items: page.items.map(toUserBlockResponse),
      nextCursor: toNextCursor(page),
    };
  }
}
