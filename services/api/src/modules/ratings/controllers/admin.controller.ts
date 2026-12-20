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
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { AdminRatingsService } from '../admin-ratings.service';
import { AdminRatingPageResponseDto } from '../dto/admin-rating-page-response.dto';
import { AdminRatingResponseDto } from '../dto/admin-rating-response.dto';
import { HideRatingDto } from '../dto/hide-rating.dto';
import { ListAdminRatingsQueryDto } from '../dto/list-admin-ratings-query.dto';

/** Ratings moderation of the admin dashboard (FR-RAT-02), behind the `ratings` flag; area `ratings`. */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.adminRatings.name)
@Controller('admin')
@RequirePermission('ratings')
@RequireFeature('ratings')
export class AdminRatingsController {
  constructor(private readonly ratings: AdminRatingsService) {}

  @Get('ratings')
  @ApiOperation({
    operationId: 'adminListRatings',
    summary: 'Ratings',
    description:
      'Admin dashboard, ratings: newest first, filtered by store, hidden or not, and low store stars (`maxStars`). Comments show also when hidden.',
  })
  @ApiOkResponse({ type: AdminRatingPageResponseDto, description: 'One page.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listRatings(
    @Query() query: ListAdminRatingsQueryDto,
  ): Promise<AdminRatingPageResponseDto> {
    return this.ratings.list(query);
  }

  @Post('ratings/:id/hide')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminHideRating',
    summary: 'Hide a rating’s comment',
    description:
      'Admin dashboard: the comment no longer shows publicly; the stars still count in the averages. Audited with the reason. Hiding a hidden rating changes nothing.',
  })
  @ApiOkResponse({
    type: AdminRatingResponseDto,
    description: 'The rating after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  hideRating(
    @Param() params: IdParamDto,
    @Body() body: HideRatingDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
  ): Promise<AdminRatingResponseDto> {
    return this.ratings.hide(params.id, body.reason, {
      userId: user.userId,
      ip: ip ?? null,
    });
  }

  @Post('ratings/:id/unhide')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminUnhideRating',
    summary: 'Show a rating’s comment again',
    description:
      'Admin dashboard: the comment shows publicly again. Audited. Showing a visible rating changes nothing.',
  })
  @ApiOkResponse({
    type: AdminRatingResponseDto,
    description: 'The rating after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  unhideRating(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
  ): Promise<AdminRatingResponseDto> {
    return this.ratings.unhide(params.id, {
      userId: user.userId,
      ip: ip ?? null,
    });
  }
}
