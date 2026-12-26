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
import { ReasonDto } from '@common/dto/reason.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { BanFeedUserUseCase } from '../../application/ban-feed-user.use-case';
import { GetFeedBanUseCase } from '../../application/get-feed-ban.use-case';
import { ListBannedFeedUsersUseCase } from '../../application/list-banned-feed-users.use-case';
import { UnbanFeedUserUseCase } from '../../application/unban-feed-user.use-case';
import { FeedBanPageResponseDto } from '../dto/feed-ban-page-response.dto';
import { FeedBanResponseDto } from '../dto/feed-ban-response.dto';
import { ListBannedFeedUsersQueryDto } from '../dto/list-banned-feed-users-query.dto';
import { toFeedBanResponse } from '../to-feed-ban-response';

/** The errors of ban and unban (contract §5.5). */
const BAN_ERRORS = [
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.NOT_FOUND,
  ErrorCode.FEED_BAN_UNCHANGED,
  ErrorCode.FEATURE_DISABLED,
  ErrorCode.TRANSACTION_CONFLICT,
  ErrorCode.SERVICE_UNAVAILABLE,
  ...ADMIN_AUTH_ERRORS,
] as const;

/** Feed bans on the admin desk (contract §5.5): a customer's state, the banned list, ban and unban; area `feed`, flag `feed`. */
@ApiTags(API_TAGS.adminFeedModeration.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequirePermission('feed')
@RequireFeature('feed')
@Controller('admin/feed')
export class AdminFeedBansController {
  constructor(
    private readonly getUseCase: GetFeedBanUseCase,
    private readonly listUseCase: ListBannedFeedUsersUseCase,
    private readonly banUseCase: BanFeedUserUseCase,
    private readonly unbanUseCase: UnbanFeedUserUseCase,
  ) {}

  @Get('banned-users')
  @ApiOperation({
    operationId: 'adminListFeedBannedUsers',
    summary: 'Customers banned from the feed',
    description:
      'Admin dashboard, banned users with «رفع الإيقاف» per row: newest ban first; `q` matches the name or the mobile number. Area `feed`.',
  })
  @ApiOkResponse({
    type: FeedBanPageResponseDto,
    description: 'One page of banned customers.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async list(
    @Query() query: ListBannedFeedUsersQueryDto,
  ): Promise<FeedBanPageResponseDto> {
    const page = await this.listUseCase.execute(
      { q: query.q },
      toPageRequest(query),
    );
    return {
      items: page.items.map(toFeedBanResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('users/:id/ban')
  @ApiOperation({
    operationId: 'adminGetFeedBan',
    summary: 'A customer’s feed ban state',
    description:
      'Admin dashboard: whether the customer is banned from the feed, since when, why, by whom and from which report. NOT_FOUND for an unknown user or one who isn’t a customer. Area `feed`.',
  })
  @ApiOkResponse({ type: FeedBanResponseDto, description: 'The ban state.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async get(@Param() params: IdParamDto): Promise<FeedBanResponseDto> {
    return toFeedBanResponse(await this.getUseCase.execute(params.id));
  }

  @Post('users/:id/ban')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminBanFeedUser',
    summary: 'Ban a customer from the feed',
    description:
      'Admin dashboard: a ban without a report; `reason` (1 to 500 characters) is what the user is told. Their posts leave browse at once, they can no longer post, answer or send messages, and every open report against them closes. The user gets `feed_banned`. FEED_BAN_UNCHANGED when already banned. Audited. Area `feed`.',
  })
  @ApiOkResponse({
    type: FeedBanResponseDto,
    description: 'The ban state, banned.',
  })
  @ApiErrorResponses(...BAN_ERRORS)
  async ban(
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
    @Param() params: IdParamDto,
    @Body() body: ReasonDto,
  ): Promise<FeedBanResponseDto> {
    return toFeedBanResponse(
      await this.banUseCase.execute(
        user.userId,
        ip ?? null,
        params.id,
        body.reason,
      ),
    );
  }

  @Post('users/:id/unban')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminUnbanFeedUser',
    summary: 'Lift a feed ban',
    description:
      'Admin dashboard, «رفع الإيقاف»: their active listings and open requests come back to browse; posts removed one by one and closed reports stay as they are. The user gets `feed_unbanned`. FEED_BAN_UNCHANGED when not banned. Body `{}`. Audited. Area `feed`.',
  })
  @ApiOkResponse({
    type: FeedBanResponseDto,
    description: 'The ban state, not banned.',
  })
  @ApiErrorResponses(...BAN_ERRORS)
  async unban(
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
    @Param() params: IdParamDto,
  ): Promise<FeedBanResponseDto> {
    return toFeedBanResponse(
      await this.unbanUseCase.execute(user.userId, ip ?? null, params.id),
    );
  }
}
