import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { PAGE_SIZE } from '@common/pagination/page-size.constants';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { BrowseFeedBuyRequestsUseCase } from '../../application/browse-feed-buy-requests.use-case';
import { GetPublicFeedBuyRequestUseCase } from '../../application/get-public-feed-buy-request.use-case';
import { BrowseFeedBuyRequestsQueryDto } from '../dto/browse-feed-buy-requests-query.dto';
import { FeedBuyRequestBoardResponseDto } from '../dto/feed-buy-request-board-response.dto';
import { FeedBuyRequestResponseDto } from '../dto/feed-buy-request-response.dto';
import { parseFeedNear } from '../parse-feed-near';
import { toFeedBuyRequestResponse } from '../to-feed-buy-request-response';

/** The buy-request board for anyone, guests included (feed.md §4.1), behind the `feed` flag. */
@ApiTags(API_TAGS.publicFeed.name)
@RequireFeature('feed')
@Controller('public/feed/buy-requests')
export class PublicFeedBuyRequestsController {
  constructor(
    private readonly browse: BrowseFeedBuyRequestsUseCase,
    private readonly getRequest: GetPublicFeedBuyRequestUseCase,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'publicListFeedBuyRequests',
    summary: 'The buy-request board',
    description:
      'Customer app, «طلبات الشراء» (the home screen’s with `limit=2`): open requests that are not expired, filtered, newest first or `nearest` to `near` (requests without a location last), with `totalCount`. The location is rounded (D-5) and the requester shows by first name (D-4). VALIDATION_FAILED for a bad filter, `nearest` without `near` (`near`), or a cursor of another query (`cursor`).',
  })
  @ApiOkResponse({
    type: FeedBuyRequestBoardResponseDto,
    description: 'One page.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async publicListFeedBuyRequests(
    @Query() query: BrowseFeedBuyRequestsQueryDto,
  ): Promise<FeedBuyRequestBoardResponseDto> {
    const page = await this.browse.execute({
      typeId: query.typeId ?? null,
      city: query.city ?? null,
      near: parseFeedNear(query.near),
      sort: query.sort ?? 'newest',
      cursor: query.cursor,
      limit: query.limit ?? PAGE_SIZE.default,
    });
    return {
      items: page.items.map((view) => toFeedBuyRequestResponse(view)),
      nextCursor: page.nextCursor,
      totalCount: page.totalCount,
    };
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'publicGetFeedBuyRequest',
    summary: 'A buy request',
    description:
      'Customer app, «تفاصيل الطلب» for a guest: an open request that is not expired. Otherwise FEED_BUY_REQUEST_NOT_FOUND with `details.reason`: `closed`, `expired`, `removed`, or null for an unknown id.',
  })
  @ApiOkResponse({
    type: FeedBuyRequestResponseDto,
    description: 'The request.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEED_BUY_REQUEST_NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async publicGetFeedBuyRequest(
    @Param() params: IdParamDto,
  ): Promise<FeedBuyRequestResponseDto> {
    return toFeedBuyRequestResponse(await this.getRequest.execute(params.id));
  }
}
