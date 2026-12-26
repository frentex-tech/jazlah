import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Ip,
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
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { CountAdminFeedBuyRequestsUseCase } from '../../application/count-admin-feed-buy-requests.use-case';
import { CountAdminFeedListingsUseCase } from '../../application/count-admin-feed-listings.use-case';
import { GetAdminFeedBuyRequestUseCase } from '../../application/get-admin-feed-buy-request.use-case';
import { GetAdminFeedListingUseCase } from '../../application/get-admin-feed-listing.use-case';
import { ListAdminFeedBuyRequestsUseCase } from '../../application/list-admin-feed-buy-requests.use-case';
import { ListAdminFeedListingsUseCase } from '../../application/list-admin-feed-listings.use-case';
import { RemoveFeedPostUseCase } from '../../application/remove-feed-post.use-case';
import { RestoreFeedPostUseCase } from '../../application/restore-feed-post.use-case';
import { AdminFeedBuyRequestCountsResponseDto } from '../dto/admin-feed-buy-request-counts-response.dto';
import { AdminFeedBuyRequestDetailResponseDto } from '../dto/admin-feed-buy-request-detail-response.dto';
import { AdminFeedBuyRequestPageResponseDto } from '../dto/admin-feed-buy-request-page-response.dto';
import { AdminFeedListingCountsResponseDto } from '../dto/admin-feed-listing-counts-response.dto';
import { AdminFeedListingDetailResponseDto } from '../dto/admin-feed-listing-detail-response.dto';
import { AdminFeedListingPageResponseDto } from '../dto/admin-feed-listing-page-response.dto';
import { ListAdminFeedBuyRequestsQueryDto } from '../dto/list-admin-feed-buy-requests-query.dto';
import { ListAdminFeedListingsQueryDto } from '../dto/list-admin-feed-listings-query.dto';
import { RemoveFeedPostDto } from '../dto/remove-feed-post.dto';
import { toAdminFeedBuyRequestDetailResponse } from '../to-admin-feed-buy-request-detail-response';
import { toAdminFeedBuyRequestResponse } from '../to-admin-feed-buy-request-response';
import { toAdminFeedListingDetailResponse } from '../to-admin-feed-listing-detail-response';
import { toAdminFeedListingResponse } from '../to-admin-feed-listing-response';

/** The errors of a list read (contract §5.3). */
const LIST_ERRORS = [
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.FEATURE_DISABLED,
  ErrorCode.SERVICE_UNAVAILABLE,
  ...ADMIN_AUTH_ERRORS,
] as const;

/** The errors of remove and restore (contract §5.3). */
const ACTION_ERRORS = [
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.NOT_FOUND,
  ErrorCode.LISTING_ACTION_NOT_ALLOWED,
  ErrorCode.FEATURE_DISABLED,
  ErrorCode.TRANSACTION_CONFLICT,
  ErrorCode.SERVICE_UNAVAILABLE,
  ...ADMIN_AUTH_ERRORS,
] as const;

/**
 * Listings and buy requests on the admin desk («إشراف الإعلانات», contract §5.3): lists,
 * tab counts, details, remove and restore; area `feed`, flag `feed`. Remove and restore
 * answer the detail, read again after the change.
 */
@ApiTags(API_TAGS.adminFeedModeration.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequirePermission('feed')
@RequireFeature('feed')
@Controller('admin/feed')
export class AdminFeedPostsController {
  constructor(
    private readonly listListings: ListAdminFeedListingsUseCase,
    private readonly countListings: CountAdminFeedListingsUseCase,
    private readonly getListing: GetAdminFeedListingUseCase,
    private readonly listBuyRequests: ListAdminFeedBuyRequestsUseCase,
    private readonly countBuyRequests: CountAdminFeedBuyRequestsUseCase,
    private readonly getBuyRequest: GetAdminFeedBuyRequestUseCase,
    private readonly removePost: RemoveFeedPostUseCase,
    private readonly restorePost: RestoreFeedPostUseCase,
  ) {}

  @Get('listings')
  @ApiOperation({
    operationId: 'adminListFeedListings',
    summary: 'Feed listings',
    description:
      'Admin dashboard, «إشراف الإعلانات»: newest first; `deleted` listings never show. Tabs: `reported=true` «بانتظار المراجعة», `status=active,paused,expired` «منشورة», `group=removed_or_banned` «مرفوضة ومحظورة». `q` matches the title or the seller’s name; `from`/`to` are Riyadh days on `createdAt`. Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminFeedListingPageResponseDto,
    description: 'One page of listings.',
  })
  @ApiErrorResponses(...LIST_ERRORS)
  async listingsPage(
    @Query() query: ListAdminFeedListingsQueryDto,
  ): Promise<AdminFeedListingPageResponseDto> {
    const page = await this.listListings.execute(
      {
        statuses: query.status,
        removedOrBanned: query.group === 'removed_or_banned' ? true : undefined,
        typeId: query.typeId,
        city: query.city,
        q: query.q,
        from: query.from,
        to: query.to,
        sellerBanned: query.sellerBanned,
        reported: query.reported,
      },
      toPageRequest(query),
    );
    return {
      items: page.items.map(toAdminFeedListingResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('listings/counts')
  @ApiOperation({
    operationId: 'adminCountFeedListings',
    summary: 'Feed listing tab counts',
    description:
      'Admin dashboard, the listing tabs and the nav badge: counted whatever the filters. Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminFeedListingCountsResponseDto,
    description: 'The counts.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listingCounts(): Promise<AdminFeedListingCountsResponseDto> {
    return this.countListings.execute();
  }

  @Get('listings/:id')
  @ApiOperation({
    operationId: 'adminGetFeedListing',
    summary: 'A feed listing',
    description:
      'Admin dashboard, listing detail: the seller’s mobile, who removed it, its newest 20 reports (conversation reports about it included) and `allowedActions`. NOT_FOUND for none or a `deleted` one. Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminFeedListingDetailResponseDto,
    description: 'The listing.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async listing(
    @Param() params: IdParamDto,
  ): Promise<AdminFeedListingDetailResponseDto> {
    return toAdminFeedListingDetailResponse(
      await this.getListing.execute(params.id),
    );
  }

  @Post('listings/:id/remove')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminRemoveFeedListing',
    summary: 'Remove a feed listing',
    description:
      'Admin dashboard: removes the listing with a reason code and an optional note (required with `other`); it leaves browse at once, every open report about it closes, and the seller gets `feed_listing_removed`. LISTING_ACTION_NOT_ALLOWED (`details: { status, action }`) when already removed. Audited. Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminFeedListingDetailResponseDto,
    description: 'The listing, `removed`.',
  })
  @ApiErrorResponses(...ACTION_ERRORS)
  async removeListing(
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
    @Param() params: IdParamDto,
    @Body() body: RemoveFeedPostDto,
  ): Promise<AdminFeedListingDetailResponseDto> {
    await this.removePost.execute(
      user.userId,
      ip ?? null,
      { type: 'feed_listing', id: params.id },
      { reasonCode: body.reasonCode, note: body.note ?? null },
    );
    return this.listing(params);
  }

  @Post('listings/:id/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminRestoreFeedListing',
    summary: 'Restore a feed listing',
    description:
      'Admin dashboard: back to `active` while `expiresAt` is ahead, else `expired`; closed reports stay closed; the seller gets `feed_listing_restored`. LISTING_ACTION_NOT_ALLOWED when not removed. Body `{}`. Audited. Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminFeedListingDetailResponseDto,
    description: 'The listing, restored.',
  })
  @ApiErrorResponses(...ACTION_ERRORS)
  async restoreListing(
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
    @Param() params: IdParamDto,
  ): Promise<AdminFeedListingDetailResponseDto> {
    await this.restorePost.execute(user.userId, ip ?? null, {
      type: 'feed_listing',
      id: params.id,
    });
    return this.listing(params);
  }

  @Get('buy-requests')
  @ApiOperation({
    operationId: 'adminListFeedBuyRequests',
    summary: 'Feed buy requests',
    description:
      'Admin dashboard, buy requests: newest first. `reported=true` keeps those with an open report, `ownerBanned` filters on the owner’s ban; `q` matches the notes or the owner’s name; `from`/`to` are Riyadh days on `createdAt`. Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminFeedBuyRequestPageResponseDto,
    description: 'One page of buy requests.',
  })
  @ApiErrorResponses(...LIST_ERRORS)
  async buyRequestsPage(
    @Query() query: ListAdminFeedBuyRequestsQueryDto,
  ): Promise<AdminFeedBuyRequestPageResponseDto> {
    const page = await this.listBuyRequests.execute(
      {
        statuses: query.status,
        typeId: query.typeId,
        city: query.city,
        q: query.q,
        from: query.from,
        to: query.to,
        ownerBanned: query.ownerBanned,
        reported: query.reported,
      },
      toPageRequest(query),
    );
    return {
      items: page.items.map(toAdminFeedBuyRequestResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('buy-requests/counts')
  @ApiOperation({
    operationId: 'adminCountFeedBuyRequests',
    summary: 'Feed buy request counts',
    description:
      'Admin dashboard, the buy request tabs: counted whatever the filters. Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminFeedBuyRequestCountsResponseDto,
    description: 'The counts.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  buyRequestCounts(): Promise<AdminFeedBuyRequestCountsResponseDto> {
    return this.countBuyRequests.execute();
  }

  @Get('buy-requests/:id')
  @ApiOperation({
    operationId: 'adminGetFeedBuyRequest',
    summary: 'A feed buy request',
    description:
      'Admin dashboard, buy request detail: who removed it, its newest 20 reports and `allowedActions`. NOT_FOUND for none or a deleted one. Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminFeedBuyRequestDetailResponseDto,
    description: 'The buy request.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async buyRequest(
    @Param() params: IdParamDto,
  ): Promise<AdminFeedBuyRequestDetailResponseDto> {
    return toAdminFeedBuyRequestDetailResponse(
      await this.getBuyRequest.execute(params.id),
    );
  }

  @Post('buy-requests/:id/remove')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminRemoveFeedBuyRequest',
    summary: 'Remove a feed buy request',
    description:
      'Admin dashboard: as removing a listing; the owner gets `feed_listing_removed`. LISTING_ACTION_NOT_ALLOWED when already removed. Audited. Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminFeedBuyRequestDetailResponseDto,
    description: 'The buy request, `removed`.',
  })
  @ApiErrorResponses(...ACTION_ERRORS)
  async removeBuyRequest(
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
    @Param() params: IdParamDto,
    @Body() body: RemoveFeedPostDto,
  ): Promise<AdminFeedBuyRequestDetailResponseDto> {
    await this.removePost.execute(
      user.userId,
      ip ?? null,
      { type: 'feed_buy_request', id: params.id },
      { reasonCode: body.reasonCode, note: body.note ?? null },
    );
    return this.buyRequest(params);
  }

  @Post('buy-requests/:id/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminRestoreFeedBuyRequest',
    summary: 'Restore a feed buy request',
    description:
      'Admin dashboard: back to `open` while `expiresAt` is ahead, else `expired`; closed reports stay closed; the owner gets `feed_listing_restored`. LISTING_ACTION_NOT_ALLOWED when not removed. Body `{}`. Audited. Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminFeedBuyRequestDetailResponseDto,
    description: 'The buy request, restored.',
  })
  @ApiErrorResponses(...ACTION_ERRORS)
  async restoreBuyRequest(
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
    @Param() params: IdParamDto,
  ): Promise<AdminFeedBuyRequestDetailResponseDto> {
    await this.restorePost.execute(user.userId, ip ?? null, {
      type: 'feed_buy_request',
      id: params.id,
    });
    return this.buyRequest(params);
  }
}
