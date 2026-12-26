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
import { GetFeedListingDetailUseCase } from '../../application/get-feed-listing-detail.use-case';
import { FeedListingDetailResponseDto } from '../dto/feed-listing-detail-response.dto';
import { FeedNearQueryDto } from '../dto/feed-near-query.dto';
import { parseFeedNear } from '../parse-feed-near';
import { toFeedListingDetailResponse } from '../to-feed-listing-detail-response';

/** A feed listing for a signed-in customer (feed.md §3.3, §4.2), behind the `feed` flag. */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.customerFeed.name)
@RequireFeature('feed')
@Controller('customer/feed/listings')
export class CustomerFeedListingsController {
  constructor(private readonly getDetail: GetFeedListingDetailUseCase) {}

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
