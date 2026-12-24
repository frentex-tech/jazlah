import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import {
  RescheduleDayListResponseDto,
  toRescheduleDayListResponse,
} from '@modules/delivery';
import { RequireFeature } from '@modules/settings';
import type { AdminCookingJobView } from '../../application/admin-cooking-job-view.type';
import { AssignCookingJobUseCase } from '../../application/assign-cooking-job.use-case';
import type { CookingJobsSummaryView } from '../../application/cooking-jobs-summary-view.type';
import type { CookingJobCandidateView } from '../../application/cooking-job-candidate-view.type';
import { GetAdminCookingJobUseCase } from '../../application/get-admin-cooking-job.use-case';
import { GetCookingJobsSummaryUseCase } from '../../application/get-cooking-jobs-summary.use-case';
import { ListAdminCookingJobsUseCase } from '../../application/list-admin-cooking-jobs.use-case';
import { ListCookingJobCandidatesUseCase } from '../../application/list-cooking-job-candidates.use-case';
import { ListCookingJobRescheduleDaysUseCase } from '../../application/list-cooking-job-reschedule-days.use-case';
import { MarkCookingJobMeatSentUseCase } from '../../application/mark-cooking-job-meat-sent.use-case';
import { RescheduleCookingJobUseCase } from '../../application/reschedule-cooking-job.use-case';
import { AdminCookingJobPageResponseDto } from '../dto/admin-cooking-job-page-response.dto';
import { AdminCookingJobResponseDto } from '../dto/admin-cooking-job-response.dto';
import { AssignCookingJobDto } from '../dto/assign-cooking-job.dto';
import { CookingJobCandidateListResponseDto } from '../dto/cooking-job-candidate-list-response.dto';
import { CookingJobsSummaryQueryDto } from '../dto/cooking-jobs-summary-query.dto';
import { CookingJobsSummaryResponseDto } from '../dto/cooking-jobs-summary-response.dto';
import { ListAdminCookingJobsQueryDto } from '../dto/list-admin-cooking-jobs-query.dto';
import { MarkMeatSentDto } from '../dto/mark-meat-sent.dto';
import { OrderCookingJobResponseDto } from '../dto/order-cooking-job-response.dto';
import { RescheduleCookingJobDto } from '../dto/reschedule-cooking-job.dto';

/**
 * The cooking jobs for admins (contract kitchens.md §5.7), behind the `kitchens` flag;
 * area `kitchens`. Every change is audited and answers what the next GET answers.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
// The order detail's `cookingJob` names it by schema only (orders cannot import cooking).
@ApiExtraModels(OrderCookingJobResponseDto)
@ApiTags(API_TAGS.adminCookingJobs.name)
@Controller('admin/cooking-jobs')
@RequirePermission('kitchens')
@RequireFeature('kitchens')
export class AdminCookingJobsController {
  constructor(
    private readonly listJobs: ListAdminCookingJobsUseCase,
    private readonly getSummary: GetCookingJobsSummaryUseCase,
    private readonly getJob: GetAdminCookingJobUseCase,
    private readonly listCandidates: ListCookingJobCandidatesUseCase,
    private readonly assignJob: AssignCookingJobUseCase,
    private readonly markSent: MarkCookingJobMeatSentUseCase,
    private readonly rescheduleJob: RescheduleCookingJobUseCase,
    private readonly rescheduleDays: ListCookingJobRescheduleDaysUseCase,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'adminListCookingJobs',
    summary: 'One day’s cooking jobs',
    description: `Admin dashboard, «مهام الطبخ»: the jobs due on \`date\` (default today), optionally of one \`status\` or \`kitchenId\`, by \`dueAt\` then id. Keyset paging: send \`nextCursor\` back as \`cursor\` until it is null; no total count.`,
  })
  @ApiOkResponse({
    type: AdminCookingJobPageResponseDto,
    description: 'One page.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async list(@Query() query: ListAdminCookingJobsQueryDto): Promise<
    Readonly<{
      items: readonly AdminCookingJobView[];
      nextCursor: string | null;
    }>
  > {
    const page = await this.listJobs.execute(query, toPageRequest(query));
    return { items: page.items, nextCursor: toNextCursor(page) };
  }

  @Get('summary')
  @ApiOperation({
    operationId: 'adminGetCookingJobsSummary',
    summary: 'The cooking page’s day strip and KPIs',
    description: `Admin dashboard, «مهام الطبخ» header: the jobs per day from \`from\` to \`to\` (default today to today + 6, at most 31 days), the KPI groups of \`date\` (default today) and the no-kitchen banner.`,
  })
  @ApiOkResponse({
    type: CookingJobsSummaryResponseDto,
    description: 'The summary.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  summary(
    @Query() query: CookingJobsSummaryQueryDto,
  ): Promise<CookingJobsSummaryView> {
    return this.getSummary.execute(query);
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'adminGetCookingJob',
    summary: 'One cooking job',
    description: `Admin dashboard, a job’s panel. NOT_FOUND for an unknown id.`,
  })
  @ApiOkResponse({ type: AdminCookingJobResponseDto, description: 'The job.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  read(@Param() params: IdParamDto): Promise<AdminCookingJobView> {
    return this.getJob.execute(params.id);
  }

  @Get(':id/reschedule-days')
  @ApiOperation({
    operationId: 'adminListCookingJobRescheduleDays',
    summary: 'Days a cooking job can move to',
    description:
      'Admin dashboard, «إعادة جدولة» day picker: the days `adminRescheduleCookingJob` accepts, by the same checks and request (an available day passes it, a FULL day is DAY_FULL there): the order’s days for its cooked delivery (a non-Adha order without its current day), and before the meat is sent every open day without a kitchen that can take the job is FULL. An Eid al-Adha order: the season days, its own day kept, each with its `slots`; a day that refuses its lines is CUT_NOT_ALLOWED or COOKING_NOT_ALLOWED, as at checkout. COOKING_JOB_TRANSITION_NOT_ALLOWED (`action` `reschedule`) for a job the move refuses; NOT_FOUND for an unknown job.',
  })
  @ApiOkResponse({
    type: RescheduleDayListResponseDto,
    description: 'The days, in date order.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async listRescheduleDays(
    @Param() params: IdParamDto,
  ): Promise<RescheduleDayListResponseDto> {
    return toRescheduleDayListResponse(
      await this.rescheduleDays.execute(params.id),
    );
  }

  @Get(':id/candidates')
  @ApiOperation({
    operationId: 'adminListCookingJobCandidates',
    summary: 'The kitchens that could take a job',
    description: `Admin dashboard, the «إسناد يدوي» picker: every active or paused kitchen with its capacity left on the job’s day, whether it serves the zone and cooks the dishes, its distance and whether it is available; available ones first, then by distance. Not paged. NOT_FOUND for an unknown job.`,
  })
  @ApiOkResponse({
    type: CookingJobCandidateListResponseDto,
    description: 'The kitchens.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async candidates(
    @Param() params: IdParamDto,
  ): Promise<Readonly<{ items: readonly CookingJobCandidateView[] }>> {
    return { items: await this.listCandidates.execute(params.id) };
  }

  @Post(':id/assign')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminAssignCookingJob',
    summary: 'Give a job to a kitchen, or move it to another',
    description: `Admin dashboard, the picker’s confirm: assigns an unassigned job, or reassigns one still \`assigned\` or \`meat_preparing\` (the day load moves). KITCHEN_PAUSED: the kitchen is paused. KITCHEN_ZONE_NOT_SERVED: it does not serve the address zone. KITCHEN_DISH_NOT_COOKED: it does not cook a dish (\`details.dishIds\`). KITCHEN_FULL: no capacity left that day (\`details: {date, remaining}\`). COOKING_JOB_TRANSITION_NOT_ALLOWED: the job is past \`meat_preparing\` or cancelled (\`details: {status, action}\`). NOT_FOUND: an unknown job or kitchen.`,
  })
  @ApiOkResponse({
    type: AdminCookingJobResponseDto,
    description: 'The job as saved.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.KITCHEN_PAUSED,
    ErrorCode.KITCHEN_ZONE_NOT_SERVED,
    ErrorCode.KITCHEN_DISH_NOT_COOKED,
    ErrorCode.KITCHEN_FULL,
    ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  assign(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: AssignCookingJobDto,
  ): Promise<AdminCookingJobView> {
    return this.assignJob.execute(params.id, body.kitchenId, user.userId);
  }

  @Post(':id/meat-sent')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminMarkCookingJobMeatSent',
    summary: 'Record the meat sent to the kitchen',
    description: `Admin dashboard, «أرسلت اللحم»: records Jazlah’s driver taking the meat to the kitchen; the job moves from \`meat_preparing\` to \`meat_sent\`. COOKING_JOB_TRANSITION_NOT_ALLOWED from any other status (\`details: {status, action}\`). NOT_FOUND for an unknown job.`,
  })
  @ApiOkResponse({
    type: AdminCookingJobResponseDto,
    description: 'The job as saved.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  markMeatSent(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: MarkMeatSentDto,
  ): Promise<AdminCookingJobView> {
    return this.markSent.execute(
      params.id,
      { name: body.courierName, phone: body.courierPhone },
      user.userId,
    );
  }

  @Post(':id/reschedule')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminRescheduleCookingJob',
    summary: 'Move a cooking job and its order to another day',
    description:
      'Admin dashboard, «إعادة جدولة»: moves a job from `unassigned` up to `cooking`, and its order’s delivery day, to `date` in one transaction (the day capacity and the kitchen’s day load move with it). Before the meat is sent, a kitchen must be able to take the job that day: it stays at its own kitchen if that one still fits, else it moves to the nearest other fitting kitchen (`assignedBy` `auto`; an `unassigned` job gets a kitchen this way); if none fits, DAY_FULL and nothing changes. A reschedule never makes a job `unassigned`. From `meat_sent` on the meat is at the kitchen, so the job stays there even over its capacity. An Eid al-Adha order moves to `slotId` (required for it, refused for any other: ADHA_SLOT_REQUIRED `missing`, `notAdhaCart`, `notOnDate`), its own day allowed in another slot; its own slot again is RESCHEDULE_SAME_DAY. ADHA_CUT_NOT_ALLOWED (`details: {date, lineIds, allowedCutIds}`) or ADHA_COOKING_NOT_ALLOWED (`details: {date, lineIds}`): the season day refuses a line’s cut or cooking, as at checkout. DAY_NOT_AVAILABLE: the day is not open for the order (cutoff, a closed day, a non-Adha order’s current day). DAY_FULL: the day capacity, or every kitchen, is full. COOKING_JOB_TRANSITION_NOT_ALLOWED: the job is `ready`, `picked_up` or `cancelled` (`details: {status, action}`). NOT_FOUND for an unknown job. The order’s own reschedule route is unchanged.',
  })
  @ApiOkResponse({
    type: AdminCookingJobResponseDto,
    description: 'The job as saved, as the next GET answers it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.DAY_NOT_AVAILABLE,
    ErrorCode.DAY_FULL,
    ErrorCode.ADHA_SLOT_REQUIRED,
    ErrorCode.ADHA_CUT_NOT_ALLOWED,
    ErrorCode.ADHA_COOKING_NOT_ALLOWED,
    ErrorCode.RESCHEDULE_SAME_DAY,
    ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  reschedule(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: RescheduleCookingJobDto,
  ): Promise<AdminCookingJobView> {
    return this.rescheduleJob.execute(
      params.id,
      body.date,
      user.userId,
      body.slotId ?? null,
    );
  }
}
