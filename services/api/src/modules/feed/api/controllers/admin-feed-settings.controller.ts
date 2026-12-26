import { Body, Controller, Get, Ip, Put } from '@nestjs/common';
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
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { GetFeedSettingsUseCase } from '../../application/get-feed-settings.use-case';
import { UpdateFeedSettingsUseCase } from '../../application/update-feed-settings.use-case';
import { FeedSettingsResponseDto } from '../dto/feed-settings-response.dto';
import { UpdateFeedSettingsDto } from '../dto/update-feed-settings.dto';

/** The feed rules as admins set them (FED-API-1, feed.md §4.7, §6), area `settings`; open while the `feed` flag is off. */
@ApiTags(API_TAGS.adminFeed.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequirePermission('settings')
@Controller('admin/feed/settings')
export class AdminFeedSettingsController {
  constructor(
    private readonly getUseCase: GetFeedSettingsUseCase,
    private readonly updateUseCase: UpdateFeedSettingsUseCase,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'adminGetFeedSettings',
    summary: 'The feed rules',
    description:
      'Admin dashboard, «سوق الأعلاف» › settings: listing life, the expiring-soon push, buy request life and the listing cap. Open while the `feed` flag is off.',
  })
  @ApiOkResponse({ type: FeedSettingsResponseDto, description: 'The rules.' })
  @ApiErrorResponses(ErrorCode.SERVICE_UNAVAILABLE, ...ADMIN_AUTH_ERRORS)
  async get(): Promise<FeedSettingsResponseDto> {
    return { ...(await this.getUseCase.execute()) };
  }

  @Put()
  @ApiOperation({
    operationId: 'adminUpdateFeedSettings',
    summary: 'Replace the feed rules',
    description:
      'Admin dashboard: saves every rule at once, audited (`feed.settings.updated`). A change applies to new and renewed listings; existing ends stay. VALIDATION_FAILED for a value out of range, or `lessThanListingHours` on `expiringSoonHours` unless it is under `listingDays × 24`; TRANSACTION_CONFLICT: send again.',
  })
  @ApiOkResponse({
    type: FeedSettingsResponseDto,
    description: 'The rules saved.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
    @Body() body: UpdateFeedSettingsDto,
  ): Promise<FeedSettingsResponseDto> {
    return {
      ...(await this.updateUseCase.execute(user.userId, ip ?? null, {
        listingDays: body.listingDays,
        expiringSoonHours: body.expiringSoonHours,
        buyRequestDays: body.buyRequestDays,
        maxActiveListings: body.maxActiveListings,
      })),
    };
  }
}
