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
import { PageQueryDto } from '@common/dto/page-query.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { FeatureFlagsService, RequireFeature } from '@modules/settings';
import { ActOnFeedReportUseCase } from '../../application/act-on-feed-report.use-case';
import { CountFeedReportsUseCase } from '../../application/count-feed-reports.use-case';
import { GetFeedReportUseCase } from '../../application/get-feed-report.use-case';
import { ListFeedReportsUseCase } from '../../application/list-feed-reports.use-case';
import { ReadFeedReportTranscriptUseCase } from '../../application/read-feed-report-transcript.use-case';
import { ActOnFeedReportDto } from '../dto/act-on-feed-report.dto';
import { AdminFeedReportDetailResponseDto } from '../dto/admin-feed-report-detail-response.dto';
import { AdminFeedReportPageResponseDto } from '../dto/admin-feed-report-page-response.dto';
import { FeedReportCountsResponseDto } from '../dto/feed-report-counts-response.dto';
import { ListFeedReportsQueryDto } from '../dto/list-feed-reports-query.dto';
import { TranscriptPageResponseDto } from '../dto/transcript-page-response.dto';
import { toAdminFeedReportDetailResponse } from '../to-admin-feed-report-detail-response';
import { toAdminFeedReportResponse } from '../to-admin-feed-report-response';
import { toTranscriptPageResponse } from '../to-transcript-page-response';

/**
 * Reports on the admin desk («بلاغات المحادثات», «تفاصيل البلاغ», contract §5.4): the
 * queue, counts, detail, actions and the audited transcript; area `feed`, flag `feed`. The
 * transcript also needs `chat`, checked in its handler (the route's flag is `feed`).
 */
@ApiTags(API_TAGS.adminFeedModeration.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequirePermission('feed')
@RequireFeature('feed')
@Controller('admin/feed/reports')
export class AdminFeedReportsController {
  constructor(
    private readonly listUseCase: ListFeedReportsUseCase,
    private readonly countUseCase: CountFeedReportsUseCase,
    private readonly getUseCase: GetFeedReportUseCase,
    private readonly actUseCase: ActOnFeedReportUseCase,
    private readonly transcriptUseCase: ReadFeedReportTranscriptUseCase,
    private readonly flags: FeatureFlagsService,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'adminListFeedReports',
    summary: 'Feed reports',
    description:
      'Admin dashboard, «بلاغات المحادثات» (`targetType=conversation`): newest first; `status=closed` covers `actioned` and `dismissed`. `q` matches a report number (`2041`, `#2041`) or the reporter’s or reported user’s name; `city` the post’s free-text city; `from`/`to` are Riyadh days on `createdAt`. Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminFeedReportPageResponseDto,
    description: 'One page of reports.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async list(
    @Query() query: ListFeedReportsQueryDto,
  ): Promise<AdminFeedReportPageResponseDto> {
    const page = await this.listUseCase.execute(
      {
        status: query.status,
        targetType: query.targetType,
        reason: query.reason,
        city: query.city,
        q: query.q,
        from: query.from,
        to: query.to,
      },
      toPageRequest(query),
    );
    return {
      items: page.items.map(toAdminFeedReportResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('counts')
  @ApiOperation({
    operationId: 'adminCountFeedReports',
    summary: 'Feed report counts',
    description:
      'Admin dashboard, the report tabs and nav badges: per target type and tab, whatever the filters. Area `feed`.',
  })
  @ApiOkResponse({
    type: FeedReportCountsResponseDto,
    description: 'The counts.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  count(): Promise<FeedReportCountsResponseDto> {
    return this.countUseCase.execute();
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'adminGetFeedReport',
    summary: 'A feed report',
    description:
      'Admin dashboard, «تفاصيل البلاغ»: the post’s status now, «بلاغات سابقة», the steps oldest first and `allowedActions` (an open report always has `dismiss` or `close`). Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminFeedReportDetailResponseDto,
    description: 'The report.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async get(
    @Param() params: IdParamDto,
  ): Promise<AdminFeedReportDetailResponseDto> {
    return toAdminFeedReportDetailResponse(
      await this.getUseCase.execute(params.id),
    );
  }

  @Post(':id/actions')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminActOnFeedReport',
    summary: 'Act on a feed report',
    description:
      'Admin dashboard, «تفاصيل البلاغ» buttons: `remove_content` removes the post the report is about (`reasonCode` required), `warn` sends `feed_warning` once, `ban` bans the reported user (`note` is the reason they are told), `close` or `dismiss` only close it. A ban or removal closes the other open reports by cascade. REPORT_ACTION_NOT_ALLOWED (`details: { status, action }`) for an action not in `allowedActions` or another admin’s action first; LISTING_ACTION_NOT_ALLOWED for a post removed since; FEED_BAN_UNCHANGED for a user banned since. Audited. Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminFeedReportDetailResponseDto,
    description: 'The report after the action.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.REPORT_ACTION_NOT_ALLOWED,
    ErrorCode.LISTING_ACTION_NOT_ALLOWED,
    ErrorCode.FEED_BAN_UNCHANGED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async act(
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
    @Param() params: IdParamDto,
    @Body() body: ActOnFeedReportDto,
  ): Promise<AdminFeedReportDetailResponseDto> {
    return toAdminFeedReportDetailResponse(
      await this.actUseCase.execute(user.userId, ip ?? null, params.id, {
        action: body.action,
        reasonCode: body.reasonCode ?? null,
        note: body.note ?? null,
      }),
    );
  }

  @Get(':id/transcript')
  @ApiOperation({
    operationId: 'adminReadFeedReportTranscript',
    summary: 'A reported conversation’s transcript',
    description:
      'Admin dashboard, the report’s chat: the messages sent up to the report, oldest first, whatever the report’s status. Every page writes an audit row («ويُسجل هذا الاطلاع»). NOT_FOUND for a listing or buy-request report. Needs the `chat` flag too. Area `feed`.',
  })
  @ApiOkResponse({
    type: TranscriptPageResponseDto,
    description: 'One page of messages.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async transcript(
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
    @Param() params: IdParamDto,
    @Query() query: PageQueryDto,
  ): Promise<TranscriptPageResponseDto> {
    await this.flags.assertEnabled('chat');
    return toTranscriptPageResponse(
      await this.transcriptUseCase.execute(
        user.userId,
        ip ?? null,
        params.id,
        toPageRequest(query),
      ),
    );
  }
}
