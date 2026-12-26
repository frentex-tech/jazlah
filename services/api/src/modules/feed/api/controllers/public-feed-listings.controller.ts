import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { PAGE_SIZE } from '@common/pagination/page-size.constants';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { BrowseFeedListingsUseCase } from '../../application/browse-feed-listings.use-case';
import { GetPublicFeedListingUseCase } from '../../application/get-public-feed-listing.use-case';
import { BrowseFeedListingsQueryDto } from '../dto/browse-feed-listings-query.dto';
import { FeedListingPageResponseDto } from '../dto/feed-listing-page-response.dto';
import { FeedListingResponseDto } from '../dto/feed-listing-response.dto';
import { FeedNearQueryDto } from '../dto/feed-near-query.dto';
import { parseFeedNear } from '../parse-feed-near';
import { toFeedListingResponse } from '../to-feed-listing-response';

/** Feed listings for anyone, guests included (feed.md §4.1), behind the `feed` flag. */
@ApiTags(API_TAGS.publicFeed.name)
@RequireFeature('feed')
@Controller('public/feed/listings')
export class PublicFeedListingsController {
  constructor(
    private readonly browse: BrowseFeedListingsUseCase,
    private readonly getListing: GetPublicFeedListingUseCase,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'publicListFeedListings',
    summary: 'Browse feed listings',
    description:
      'Customer app, «سوق الأعلاف» and «إعلانات قريبة منك» (`sort=nearest&limit=3`): live listings only (`active`, not past `expiresAt`), filtered and sorted, with `totalCount` for «عرض 24 إعلانًا». The location is rounded (D-5). VALIDATION_FAILED for a bad filter, `priceMin > priceMax` (`priceMax`), `nearest` without `near` (`near`), or a cursor of another query (`cursor`).',
  })
  @ApiOkResponse({ type: FeedListingPageResponseDto, description: 'One page.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async publicListFeedListings(
    @Query() query: BrowseFeedListingsQueryDto,
  ): Promise<FeedListingPageResponseDto> {
    const near = parseFeedNear(query.near);
    const page = await this.browse.execute({
      ...(query.typeId === undefined ? {} : { typeId: query.typeId }),
      ...(query.city === undefined ? {} : { city: query.city }),
      ...(query.priceMin === undefined ? {} : { priceMin: query.priceMin }),
      ...(query.priceMax === undefined ? {} : { priceMax: query.priceMax }),
      ...(query.deliveryAvailable === undefined
        ? {}
        : { deliveryAvailable: true }),
      ...(query.q === undefined ? {} : { q: query.q }),
      ...(near === null ? {} : { near }),
      sort: query.sort ?? 'newest',
      ...(query.cursor === undefined ? {} : { cursor: query.cursor }),
      limit: query.limit ?? PAGE_SIZE.default,
    });
    return {
      items: page.items.map((view) => toFeedListingResponse(view)),
      nextCursor: page.nextCursor,
      totalCount: page.totalCount,
    };
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'publicGetFeedListing',
    summary: 'A feed listing',
    description:
      "Customer app, «تفاصيل الإعلان» for a guest: a live listing only, without the seller's phone. Otherwise FEED_LISTING_NOT_FOUND with `details.reason`: `removed` or `deleted` (show «تفاصيل الإعلان · محذوف»), `expired` or `paused` («الإعلان غير متاح»), or null for an unknown id. Each answer counts a view.",
  })
  @ApiOkResponse({ type: FeedListingResponseDto, description: 'The listing.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEED_LISTING_NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async publicGetFeedListing(
    @Param() params: IdParamDto,
    @Query() query: FeedNearQueryDto,
  ): Promise<FeedListingResponseDto> {
    return toFeedListingResponse(
      await this.getListing.execute(
        params.id,
        parseFeedNear(query.near) ?? undefined,
      ),
    );
  }
}
