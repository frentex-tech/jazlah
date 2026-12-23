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
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { notImplemented } from '@common/errors/not-implemented';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { AdminCookingJobPageResponseDto } from '../dto/admin-cooking-job-page-response.dto';
import { AdminCookingJobResponseDto } from '../dto/admin-cooking-job-response.dto';
import { AssignCookingJobDto } from '../dto/assign-cooking-job.dto';
import { CookingJobCandidateListResponseDto } from '../dto/cooking-job-candidate-list-response.dto';
import { CookingJobsSummaryQueryDto } from '../dto/cooking-jobs-summary-query.dto';
import { CookingJobsSummaryResponseDto } from '../dto/cooking-jobs-summary-response.dto';
import { ListAdminCookingJobsQueryDto } from '../dto/list-admin-cooking-jobs-query.dto';
import { MarkMeatSentDto } from '../dto/mark-meat-sent.dto';

const TASK = 'KIT-API-2';
const UNTIL = 'Until KIT-API-2 lands: NOT_IMPLEMENTED.';

/**
 * The cooking jobs for admins (contract kitchens.md §5.7), area `kitchens`. The contract
 * skeleton of KIT-API-2: every route answers NOT_IMPLEMENTED until its logic lands, which
 * also adds the `kitchens` flag check (FEATURE_DISABLED, documented already) and the audit.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.adminCookingJobs.name)
@Controller('admin/cooking-jobs')
@RequirePermission('kitchens')
export class AdminCookingJobsController {
  @Get()
  @ApiOperation({
    operationId: 'adminListCookingJobs',
    summary: 'One day’s cooking jobs',
    description: `Admin dashboard, «مهام الطبخ»: the jobs due on \`date\` (default today), optionally of one \`status\` or \`kitchenId\`, by \`dueAt\` then id. Keyset paging: send \`nextCursor\` back as \`cursor\` until it is null; no total count. ${UNTIL}`,
  })
  @ApiOkResponse({
    type: AdminCookingJobPageResponseDto,
    description: 'One page.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  list(
    @Query() query: ListAdminCookingJobsQueryDto,
  ): Promise<AdminCookingJobPageResponseDto> {
    return notImplemented(TASK, query);
  }

  @Get('summary')
  @ApiOperation({
    operationId: 'adminGetCookingJobsSummary',
    summary: 'The cooking page’s day strip and KPIs',
    description: `Admin dashboard, «مهام الطبخ» header: the jobs per day from \`from\` to \`to\` (default today to today + 6, at most 31 days), the KPI groups of \`date\` (default today) and the no-kitchen banner. ${UNTIL}`,
  })
  @ApiOkResponse({
    type: CookingJobsSummaryResponseDto,
    description: 'The summary.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  summary(
    @Query() query: CookingJobsSummaryQueryDto,
  ): Promise<CookingJobsSummaryResponseDto> {
    return notImplemented(TASK, query);
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'adminGetCookingJob',
    summary: 'One cooking job',
    description: `Admin dashboard, a job’s panel. NOT_FOUND for an unknown id. ${UNTIL}`,
  })
  @ApiOkResponse({ type: AdminCookingJobResponseDto, description: 'The job.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  read(@Param() params: IdParamDto): Promise<AdminCookingJobResponseDto> {
    return notImplemented(TASK, params);
  }

  @Get(':id/candidates')
  @ApiOperation({
    operationId: 'adminListCookingJobCandidates',
    summary: 'The kitchens that could take a job',
    description: `Admin dashboard, the «إسناد يدوي» picker: every active or paused kitchen with its capacity left on the job’s day, whether it serves the zone and cooks the dishes, its distance and whether it is available; available ones first, then by distance. Not paged. NOT_FOUND for an unknown job. ${UNTIL}`,
  })
  @ApiOkResponse({
    type: CookingJobCandidateListResponseDto,
    description: 'The kitchens.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  candidates(
    @Param() params: IdParamDto,
  ): Promise<CookingJobCandidateListResponseDto> {
    return notImplemented(TASK, params);
  }

  @Post(':id/assign')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminAssignCookingJob',
    summary: 'Give a job to a kitchen, or move it to another',
    description: `Admin dashboard, the picker’s confirm: assigns an unassigned job, or reassigns one still \`assigned\` or \`meat_preparing\` (the day load moves). KITCHEN_PAUSED: the kitchen is paused. KITCHEN_ZONE_NOT_SERVED: it does not serve the address zone. KITCHEN_DISH_NOT_COOKED: it does not cook a dish (\`details.dishIds\`). KITCHEN_FULL: no capacity left that day (\`details: {date, remaining}\`). COOKING_JOB_TRANSITION_NOT_ALLOWED: the job is past \`meat_preparing\` or cancelled (\`details: {status, action}\`). NOT_FOUND: an unknown job or kitchen. ${UNTIL}`,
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
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  assign(
    @Param() params: IdParamDto,
    @Body() body: AssignCookingJobDto,
  ): Promise<AdminCookingJobResponseDto> {
    return notImplemented(TASK, params, body);
  }

  @Post(':id/meat-sent')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminMarkCookingJobMeatSent',
    summary: 'Record the meat sent to the kitchen',
    description: `Admin dashboard, «أرسلت اللحم»: records Jazlah’s driver taking the meat to the kitchen; the job moves from \`meat_preparing\` to \`meat_sent\`. COOKING_JOB_TRANSITION_NOT_ALLOWED from any other status (\`details: {status, action}\`). NOT_FOUND for an unknown job. ${UNTIL}`,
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
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  markMeatSent(
    @Param() params: IdParamDto,
    @Body() body: MarkMeatSentDto,
  ): Promise<AdminCookingJobResponseDto> {
    return notImplemented(TASK, params, body);
  }
}
