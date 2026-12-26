import { Controller, Get, Param, Query } from '@nestjs/common';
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
import { BrowseFeedListingsUseCase } from '../../application/browse-feed-listings.use-case';
import { GetFeedListingDetailUseCase } from '../../application/get-feed-listing-detail.use-case';
import { BrowseFeedListingsQueryDto } from '../dto/browse-feed-listings-query.dto';
import { FeedListingDetailResponseDto } from '../dto/feed-listing-detail-response.dto';
import { FeedListingPageResponseDto } from '../dto/feed-listing-page-response.dto';
import { FeedNearQueryDto } from '../dto/feed-near-query.dto';
import { parseFeedNear } from '../parse-feed-near';
import { toBrowseFeedListingsQuery } from '../to-browse-feed-listings-query';
import { toFeedListingDetailResponse } from '../to-feed-listing-detail-response';
import { toFeedListingResponse } from '../to-feed-listing-response';

/** Feed listings for a signed-in customer (feed.md §3.3, §4.1, §4.2), behind the `feed` flag. */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.customerFeed.name)
@RequireFeature('feed')
@Controller('customer/feed/listings')
export class CustomerFeedListingsController {
  constructor(
    private readonly browse: BrowseFeedListingsUseCase,
    private readonly getDetail: GetFeedListingDetailUseCase,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'customerListFeedListings',
    summary: 'Browse feed listings, signed in',
    description:
      'Customer app, «سوق الأعلاف» when signed in: as `publicListFeedListings` (same query, page and errors), without the listings of sellers the caller blocked (`totalCount` too). A guest calls the public list.',
  })
  @ApiOkResponse({ type: FeedListingPageResponseDto, description: 'One page.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async customerListFeedListings(
    @Query() query: BrowseFeedListingsQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<FeedListingPageResponseDto> {
    const page = await this.browse.execute(
      toBrowseFeedListingsQuery(query),
      user.userId,
    );
    return {
      items: page.items.map((view) => toFeedListingResponse(view)),
      nextCursor: page.nextCursor,
      totalCount: page.totalCount,
    };
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'customerGetFeedListing',
    summary: 'A feed listing, signed in',
    description:
      "Customer app, «تفاصيل الإعلان»: the public listing plus the seller's phone («اتصال»), `isMine`, the block flags and `canChat` («ابدأ محادثة» only when true). A live listing only, as the public detail (FEED_LISTING_NOT_FOUND with `details.reason`), except that the owner reads it in any status but `deleted`. Others' reads count a view.",
  })
  @ApiOkResponse({
    type: FeedListingDetailResponseDto,
    description: 'The listing.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEED_LISTING_NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async customerGetFeedListing(
    @Param() params: IdParamDto,
    @Query() query: FeedNearQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<FeedListingDetailResponseDto> {
    return toFeedListingDetailResponse(
      await this.getDetail.execute(
        user.userId,
        params.id,
        parseFeedNear(query.near) ?? undefined,
      ),
    );
  }
}
