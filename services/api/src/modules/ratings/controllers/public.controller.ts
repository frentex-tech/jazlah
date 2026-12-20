import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { ReviewPageResponseDto } from '../dto/review-page-response.dto';
import { PublicReviewsService } from '../public-reviews.service';

/** Public reviews of stores and products (FR-RAT-02), behind the `ratings` flag. */
@ApiTags(API_TAGS.publicReviews.name)
@Controller('public')
@RequireFeature('ratings')
export class PublicReviewsController {
  constructor(private readonly reviews: PublicReviewsService) {}

  @Get('vendors/:id/reviews')
  @ApiOperation({
    operationId: 'publicListVendorReviews',
    summary: 'A store’s reviews',
    description:
      'Customer app, store page; public. Newest first, with `summary` (average store stars, one decimal, and count). A comment an admin hid shows as null; its stars still count. An unknown store has no reviews. FEATURE_DISABLED while `features.ratings` is off: hide the stars and reviews.',
  })
  @ApiOkResponse({ type: ReviewPageResponseDto, description: 'One page.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  vendorReviews(
    @Param() params: IdParamDto,
    @Query() query: PageQueryDto,
  ): Promise<ReviewPageResponseDto> {
    return this.reviews.ofVendor(params.id, query);
  }

  @Get('products/:id/reviews')
  @ApiOperation({
    operationId: 'publicListProductReviews',
    summary: 'A product’s reviews',
    description:
      'Customer app, product page; public. The ratings of the orders the product was in (their order stars), newest first, with `summary`. A comment an admin hid shows as null; its stars still count. FEATURE_DISABLED while `features.ratings` is off.',
  })
  @ApiOkResponse({ type: ReviewPageResponseDto, description: 'One page.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  productReviews(
    @Param() params: IdParamDto,
    @Query() query: PageQueryDto,
  ): Promise<ReviewPageResponseDto> {
    return this.reviews.ofProduct(params.id, query);
  }
}
