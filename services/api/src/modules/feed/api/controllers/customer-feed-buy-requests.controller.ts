import {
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
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { BrowseFeedBuyRequestsUseCase } from '../../application/browse-feed-buy-requests.use-case';
import { GetFeedBuyRequestDetailUseCase } from '../../application/get-feed-buy-request-detail.use-case';
import { RespondToFeedBuyRequestUseCase } from '../../application/respond-to-feed-buy-request.use-case';
import { BrowseFeedBuyRequestsQueryDto } from '../dto/browse-feed-buy-requests-query.dto';
import { FeedBuyRequestBoardResponseDto } from '../dto/feed-buy-request-board-response.dto';
import { FeedBuyRequestDetailResponseDto } from '../dto/feed-buy-request-detail-response.dto';
import { ConversationResponseDto } from '@modules/chat';
import { toBrowseFeedBuyRequestsQuery } from '../to-browse-feed-buy-requests-query';
import { toFeedBuyRequestDetailResponse } from '../to-feed-buy-request-detail-response';
import { toFeedBuyRequestResponse } from '../to-feed-buy-request-response';

/** The board (§4.1) and a buy request for a signed-in customer (feed.md §4.2) and the seller's respond (§4.5), behind the `feed` flag. */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.customerFeed.name)
@RequireFeature('feed')
@Controller('customer/feed/buy-requests')
export class CustomerFeedBuyRequestsController {
  constructor(
    private readonly browse: BrowseFeedBuyRequestsUseCase,
    private readonly getDetail: GetFeedBuyRequestDetailUseCase,
    private readonly respond: RespondToFeedBuyRequestUseCase,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'customerListFeedBuyRequests',
    summary: 'The buy-request board, signed in',
    description:
      'Customer app, «طلبات الشراء» when signed in: as `publicListFeedBuyRequests` (same query, page and errors), without the requests of users the caller blocked (`totalCount` too). A guest calls the public board.',
  })
  @ApiOkResponse({
    type: FeedBuyRequestBoardResponseDto,
    description: 'One page.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async customerListFeedBuyRequests(
    @Query() query: BrowseFeedBuyRequestsQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<FeedBuyRequestBoardResponseDto> {
    const page = await this.browse.execute(
      toBrowseFeedBuyRequestsQuery(query),
      user.userId,
    );
    return {
      items: page.items.map((view) => toFeedBuyRequestResponse(view)),
      nextCursor: page.nextCursor,
      totalCount: page.totalCount,
    };
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'customerGetFeedBuyRequest',
    summary: 'A buy request (signed in)',
    description:
      'Customer app, «تفاصيل الطلب»: as the public detail, plus `isMine`, `canRespond` (show «أرسل عرضك» only when true) and the block flags. The owner reads theirs in any status; others get FEED_BUY_REQUEST_NOT_FOUND with `details.reason` (`closed`, `expired`, `removed`, or null) unless it is open.',
  })
  @ApiOkResponse({
    type: FeedBuyRequestDetailResponseDto,
    description: 'The request.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEED_BUY_REQUEST_NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async customerGetFeedBuyRequest(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<FeedBuyRequestDetailResponseDto> {
    return toFeedBuyRequestDetailResponse(
      await this.getDetail.execute(params.id, user.userId),
    );
  }

  @Post(':id/respond')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerRespondToFeedBuyRequest',
    summary: 'Respond to a buy request',
    description:
      'Customer app, «أرسل عرضك»: opens (or returns) the seller’s conversation with the requester and answers it in chat’s conversation shape (chat.md §3.1). FEATURE_DISABLED with `details.feature` `chat` while chat is off. FEED_SELLER_REQUIRED before approval. A seller who already responded gets the same conversation whatever the request’s status. Otherwise FEED_BUY_REQUEST_CLOSED (`details.status`: `closed` or `expired`), FEED_BUY_REQUEST_NOT_FOUND (removed or unknown), CONVERSATION_SELF on the caller’s own request; USER_BLOCKED (`details.blockedBy`) when either side blocked the other. Only the first respond raises `responsesCount` and notifies the requester. NOT_FOUND while chat is not available.',
  })
  @ApiOkResponse({
    type: ConversationResponseDto,
    description: 'The conversation, as chat answers it.',
  })
  @ApiErrorResponses(
    ErrorCode.FEED_BANNED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEED_SELLER_REQUIRED,
    ErrorCode.FEED_BUY_REQUEST_CLOSED,
    ErrorCode.FEED_BUY_REQUEST_NOT_FOUND,
    ErrorCode.CONVERSATION_SELF,
    ErrorCode.USER_BLOCKED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ErrorCode.TRANSACTION_CONFLICT,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async customerRespondToFeedBuyRequest(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ConversationResponseDto> {
    return (await this.respond.execute(
      params.id,
      user.userId,
    )) as ConversationResponseDto;
  }
}
