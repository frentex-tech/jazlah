import { Body, Controller, Get, HttpStatus, Post, Res } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { CUSTOMER_AUTH_ERRORS } from '@common/decorators/customer-auth-errors.constants';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { ApplyAsFeedSellerUseCase } from '../../application/apply-as-feed-seller.use-case';
import { GetMyFeedSellerStatusUseCase } from '../../application/get-my-feed-seller-status.use-case';
import { ApplyFeedSellerDto } from '../dto/apply-feed-seller.dto';
import { FeedMeResponseDto } from '../dto/feed-me-response.dto';
import { FeedSellerApplicationResponseDto } from '../dto/feed-seller-application-response.dto';
import { toFeedSellerApplicationResponse } from '../to-feed-seller-application-response';

/** A customer's feed seller status and application (FED-API-1, feed.md §4.3), behind the `feed` flag. */
@ApiTags(API_TAGS.customerFeed.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('feed')
@Controller('customer/feed')
export class CustomerFeedSellersController {
  constructor(
    private readonly meUseCase: GetMyFeedSellerStatusUseCase,
    private readonly applyUseCase: ApplyAsFeedSellerUseCase,
  ) {}

  @Get('me')
  @ApiOperation({
    operationId: 'customerGetFeedMe',
    summary: 'My feed seller status',
    description:
      'Customer app, «سوق الأعلاف»: which seller screen to show (`sellerStatus`), the latest application, the «إعلاناتي» tab counts and the listing cap. A listing whose end passed counts as expired at once. FEATURE_DISABLED while the `feed` flag is off.',
  })
  @ApiOkResponse({ type: FeedMeResponseDto, description: 'The seller state.' })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async me(@CurrentUser() user: AuthenticatedUser): Promise<FeedMeResponseDto> {
    const me = await this.meUseCase.execute(user.userId);
    return {
      ...me,
      application:
        me.application === null
          ? null
          : toFeedSellerApplicationResponse(me.application),
      listingCounts: { ...me.listingCounts },
    };
  }

  @Post('seller-applications')
  @ApiOperation({
    operationId: 'customerApplyFeedSeller',
    summary: 'Apply to sell feed',
    description:
      'Customer app, «طلب التسجيل كبائع»: sends the application (201). While one is pending, answers it with 200 and changes nothing, so a double tap gives one application; after a rejection a new one may be sent. Errors: VALIDATION_FAILED (also `isFeedType` on `typeIds` for an unknown type); FEED_ALREADY_SELLER; FEED_TYPE_HIDDEN (`details.typeId`); MEDIA_NOT_FOUND (`details.mediaId`): no `feed.seller-document` file uploaded by this user with that id; MEDIA_NOT_READY: the upload was not confirmed; TRANSACTION_CONFLICT: send again.',
  })
  @ApiCreatedResponse({
    type: FeedSellerApplicationResponseDto,
    description: 'The new pending application.',
  })
  @ApiOkResponse({
    type: FeedSellerApplicationResponseDto,
    description: 'The application already pending; nothing changed.',
  })
  @ApiErrorResponses(
    ErrorCode.FEED_BANNED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEED_ALREADY_SELLER,
    ErrorCode.FEED_TYPE_HIDDEN,
    ErrorCode.MEDIA_NOT_FOUND,
    ErrorCode.MEDIA_NOT_READY,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async apply(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: ApplyFeedSellerDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<FeedSellerApplicationResponseDto> {
    const { application, created } = await this.applyUseCase.execute({
      userId: user.userId,
      businessName: body.businessName,
      crNumber: body.crNumber ?? null,
      city: body.city,
      typeIds: body.typeIds,
      documentMediaId: body.documentMediaId ?? null,
      notes: body.notes ?? null,
    });
    response.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    return toFeedSellerApplicationResponse(application);
  }
}
