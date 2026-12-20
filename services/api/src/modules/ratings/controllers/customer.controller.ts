import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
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
import { CustomerRatingsService } from '../customer-ratings.service';
import { CreateRatingDto } from '../dto/create-rating.dto';
import { RatingResponseDto } from '../dto/rating-response.dto';

/** The customer's ratings of received orders (RAT-API-1), behind the `ratings` flag. */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.customerRatings.name)
@Controller('customer')
@RequireFeature('ratings')
export class CustomerRatingsController {
  constructor(private readonly ratings: CustomerRatingsService) {}

  @Post('orders/:id/rating')
  @ApiOperation({
    operationId: 'customerRateOrder',
    summary: 'Rate a received order',
    description:
      'Customer app, order screen and the rating request push: once per order, after it was delivered or collected (RATING_ORDER_NOT_RECEIVED before, with `details.status`; RATING_ALREADY_EXISTS for a second rating). `deliveryStars` is ignored for a pickup order. Earns the `rating` loyalty bonus (Loyalty settings `ratingPoints`) while loyalty is on. NOT_FOUND for an order that is not the customer’s. FEATURE_DISABLED while `features.ratings` is off.',
  })
  @ApiCreatedResponse({ type: RatingResponseDto, description: 'The rating.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.RATING_ORDER_NOT_RECEIVED,
    ErrorCode.RATING_ALREADY_EXISTS,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  rateOrder(
    @Param() params: IdParamDto,
    @Body() body: CreateRatingDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<RatingResponseDto> {
    return this.ratings.create(user.userId, params.id, body);
  }

  @Get('orders/:id/rating')
  @ApiOperation({
    operationId: 'customerGetOrderRating',
    summary: 'My rating of an order',
    description:
      'Customer app, order screen: the rating, or NOT_FOUND when the order is not rated yet (show «قيّم طلبك» for a delivered or collected order) or not the customer’s. FEATURE_DISABLED while `features.ratings` is off.',
  })
  @ApiOkResponse({ type: RatingResponseDto, description: 'The rating.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  getOrderRating(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<RatingResponseDto> {
    return this.ratings.get(user.userId, params.id);
  }
}
