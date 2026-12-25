import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiHeader,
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
import { IdempotencyKey } from '@common/decorators/idempotency-key.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { ApplyMyFeedListingActionUseCase } from '../../application/apply-my-feed-listing-action.use-case';
import { CreateMyFeedListingUseCase } from '../../application/create-my-feed-listing.use-case';
import { GetMyFeedListingUseCase } from '../../application/get-my-feed-listing.use-case';
import { ListMyFeedListingsUseCase } from '../../application/list-my-feed-listings.use-case';
import { UpdateMyFeedListingUseCase } from '../../application/update-my-feed-listing.use-case';
import { CreateMyFeedListingDto } from '../dto/create-my-feed-listing.dto';
import { ListMyFeedListingsQueryDto } from '../dto/list-my-feed-listings-query.dto';
import { MyFeedListingPageResponseDto } from '../dto/my-feed-listing-page-response.dto';
import { MyFeedListingResponseDto } from '../dto/my-feed-listing-response.dto';
import { UpdateMyFeedListingDto } from '../dto/update-my-feed-listing.dto';
import { toFeedListingChanges } from '../to-feed-listing-changes';
import { toFeedListingFields } from '../to-feed-listing-fields';
import { toMyFeedListingResponse } from '../to-my-feed-listing-response';

/** The status actions' errors (feed.md §4.4). */
const ACTION_ERRORS = [
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.FEED_SELLER_REQUIRED,
  ErrorCode.NOT_FOUND,
  ErrorCode.FEED_LISTING_ACTION_NOT_ALLOWED,
  ErrorCode.FEED_LISTING_LIMIT,
  ErrorCode.FEATURE_DISABLED,
  ErrorCode.SERVICE_UNAVAILABLE,
  ErrorCode.TRANSACTION_CONFLICT,
  ...CUSTOMER_AUTH_ERRORS,
] as const;

/**
 * «إعلاناتي»: an approved seller's own listings (feed.md §4.4), behind the `feed` flag.
 * Every route first checks the caller is an approved seller (FEED_SELLER_REQUIRED);
 * another user's listing is NOT_FOUND. Every answer is the next GET's body.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.customerFeed.name)
@RequireFeature('feed')
@Controller('customer/feed/my/listings')
export class MyFeedListingsController {
  constructor(
    private readonly createListing: CreateMyFeedListingUseCase,
    private readonly listListings: ListMyFeedListingsUseCase,
    private readonly getListing: GetMyFeedListingUseCase,
    private readonly updateListing: UpdateMyFeedListingUseCase,
    private readonly applyAction: ApplyMyFeedListingActionUseCase,
  ) {}

  @Post()
  @ApiOperation({
    operationId: 'customerCreateFeedListing',
    summary: 'Post a listing',
    description:
      "Customer app, «انشر إعلانك»: a new `active` listing, live for `listingDays` (no review, D-1). VALIDATION_FAILED also for a weight on ton or kg (`unitWeightKg`), `minOrderQuantity` over `quantity`, delivery notes without delivery, or an unknown type (`typeId`). FEED_TYPE_HIDDEN (`details.typeId`), MEDIA_NOT_FOUND / MEDIA_NOT_READY (`details.mediaId`: not the caller's `feed.listing-image`, another listing's photo, or not confirmed), FEED_LISTING_LIMIT (`details.max`) at `maxActiveListings` active plus paused listings. FEED_SELLER_REQUIRED before approval.",
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'A UUID made once per attempt and sent again on a retry of it: the same key with the same body answers the first listing with 200 (the first answer is 201). A different body gives IDEMPOTENCY_KEY_REUSED. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.',
    schema: {
      type: 'string',
      format: 'uuid',
      example: '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90',
    },
  })
  @ApiCreatedResponse({
    type: MyFeedListingResponseDto,
    description: 'The new listing, as the owner sees it.',
  })
  @ApiOkResponse({
    type: MyFeedListingResponseDto,
    description:
      'A repeat of an earlier request with the same key and body: the listing it made; nothing changed.',
  })
  @ApiErrorResponses(
    ErrorCode.FEED_BANNED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEED_SELLER_REQUIRED,
    ErrorCode.FEED_TYPE_HIDDEN,
    ErrorCode.MEDIA_NOT_FOUND,
    ErrorCode.MEDIA_NOT_READY,
    ErrorCode.FEED_LISTING_LIMIT,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ErrorCode.TRANSACTION_CONFLICT,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async createMyFeedListing(
    @IdempotencyKey() idempotencyKey: string,
    @Body() body: CreateMyFeedListingDto,
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) response: Response,
  ): Promise<MyFeedListingResponseDto> {
    const { listing, created } = await this.createListing.execute(
      user.userId,
      toFeedListingFields(body),
      idempotencyKey,
    );
    response.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    return toMyFeedListingResponse(listing);
  }

  @Get()
  @ApiOperation({
    operationId: 'customerListMyFeedListings',
    summary: 'My listings',
    description:
      'Customer app, «إعلاناتي»: newest first; `status` picks a tab (as of now, so a listing past `expiresAt` is under `expired`); without it every listing but deleted ones. FEED_SELLER_REQUIRED before approval.',
  })
  @ApiOkResponse({
    type: MyFeedListingPageResponseDto,
    description: 'One page.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEED_SELLER_REQUIRED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async listMyFeedListings(
    @Query() query: ListMyFeedListingsQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyFeedListingPageResponseDto> {
    const page = await this.listListings.execute(
      user.userId,
      query.status,
      toPageRequest(query),
    );
    return {
      items: page.items.map(toMyFeedListingResponse),
      nextCursor: page.nextCursor,
    };
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'customerGetMyFeedListing',
    summary: 'One of my listings',
    description:
      "Customer app, the owner's listing in any status, `deleted` included. NOT_FOUND for another user's. FEED_SELLER_REQUIRED before approval.",
  })
  @ApiOkResponse({
    type: MyFeedListingResponseDto,
    description: 'The listing.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEED_SELLER_REQUIRED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async getMyFeedListing(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyFeedListingResponseDto> {
    return toMyFeedListingResponse(
      await this.getListing.execute(user.userId, params.id),
    );
  }

  @Patch(':id')
  @ApiOperation({
    operationId: 'customerUpdateMyFeedListing',
    summary: 'Edit my listing',
    description:
      'Customer app, «تعديل»: any subset of the POST fields on an `active`, `paused` or `expired` listing; the status and `expiresAt` stay. `imageMediaIds` replaces the gallery. The errors of the POST without the idempotency ones, plus NOT_FOUND and FEED_LISTING_ACTION_NOT_ALLOWED (`details: {status, action}`) for a removed or deleted listing.',
  })
  @ApiOkResponse({
    type: MyFeedListingResponseDto,
    description: 'The listing.',
  })
  @ApiErrorResponses(
    ErrorCode.FEED_BANNED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEED_SELLER_REQUIRED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEED_LISTING_ACTION_NOT_ALLOWED,
    ErrorCode.FEED_TYPE_HIDDEN,
    ErrorCode.MEDIA_NOT_FOUND,
    ErrorCode.MEDIA_NOT_READY,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ErrorCode.TRANSACTION_CONFLICT,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async updateMyFeedListing(
    @Param() params: IdParamDto,
    @Body() body: UpdateMyFeedListingDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyFeedListingResponseDto> {
    return toMyFeedListingResponse(
      await this.updateListing.execute(
        user.userId,
        params.id,
        toFeedListingChanges(body),
      ),
    );
  }

  @Post(':id/pause')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerPauseMyFeedListing',
    summary: 'Pause my listing',
    description:
      'Customer app, «إيقاف»: `active` → `paused` (the clock keeps running); already paused answers the listing unchanged. Otherwise FEED_LISTING_ACTION_NOT_ALLOWED (`details: {status, action}`).',
  })
  @ApiOkResponse({
    type: MyFeedListingResponseDto,
    description: 'The listing.',
  })
  @ApiErrorResponses(...ACTION_ERRORS)
  async pauseMyFeedListing(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyFeedListingResponseDto> {
    return toMyFeedListingResponse(
      await this.applyAction.execute(user.userId, params.id, 'pause'),
    );
  }

  @Post(':id/resume')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerResumeMyFeedListing',
    summary: 'Resume my listing',
    description:
      'Customer app, «تفعيل»: `paused` → `active`, within `maxActiveListings` (FEED_LISTING_LIMIT, `details.max`); already active answers the listing unchanged. Otherwise FEED_LISTING_ACTION_NOT_ALLOWED.',
  })
  @ApiOkResponse({
    type: MyFeedListingResponseDto,
    description: 'The listing.',
  })
  @ApiErrorResponses(ErrorCode.FEED_BANNED, ...ACTION_ERRORS)
  async resumeMyFeedListing(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyFeedListingResponseDto> {
    return toMyFeedListingResponse(
      await this.applyAction.execute(user.userId, params.id, 'resume'),
    );
  }

  @Post(':id/renew')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerRenewMyFeedListing',
    summary: 'Renew my listing',
    description:
      'Customer app, «تجديد»: `expiresAt = now + listingDays`, so the expiring-soon push warns again. `active` and `paused` keep their status; `expired` becomes `active` within `maxActiveListings` (FEED_LISTING_LIMIT). The listing keeps its place in `newest` (D-8). Otherwise FEED_LISTING_ACTION_NOT_ALLOWED.',
  })
  @ApiOkResponse({
    type: MyFeedListingResponseDto,
    description: 'The listing.',
  })
  @ApiErrorResponses(ErrorCode.FEED_BANNED, ...ACTION_ERRORS)
  async renewMyFeedListing(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyFeedListingResponseDto> {
    return toMyFeedListingResponse(
      await this.applyAction.execute(user.userId, params.id, 'renew'),
    );
  }

  @Delete(':id')
  @ApiOperation({
    operationId: 'customerDeleteMyFeedListing',
    summary: 'Delete my listing',
    description:
      'Customer app, «حذف»: `active`, `paused` or `expired` → `deleted` (D-6: hidden everywhere, the row stays for conversations and reports); already deleted answers the listing unchanged. A removed listing: FEED_LISTING_ACTION_NOT_ALLOWED.',
  })
  @ApiOkResponse({
    type: MyFeedListingResponseDto,
    description: 'The listing.',
  })
  @ApiErrorResponses(...ACTION_ERRORS)
  async deleteMyFeedListing(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyFeedListingResponseDto> {
    return toMyFeedListingResponse(
      await this.applyAction.execute(user.userId, params.id, 'delete'),
    );
  }
}
