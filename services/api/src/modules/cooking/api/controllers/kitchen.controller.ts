import {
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
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { KITCHEN_AUTH_ERRORS } from '@common/decorators/kitchen-auth-errors.constants';
import { IdParamDto } from '@common/dto/id-param.dto';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { notImplemented } from '@common/errors/not-implemented';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { KitchenJobListResponseDto } from '../dto/kitchen-job-list-response.dto';
import { KitchenJobPageResponseDto } from '../dto/kitchen-job-page-response.dto';
import { KitchenJobResponseDto } from '../dto/kitchen-job-response.dto';
import { ListKitchenJobsQueryDto } from '../dto/list-kitchen-jobs-query.dto';

const TASK = 'KIT-API-2';
const UNTIL = 'Until KIT-API-2 lands: NOT_IMPLEMENTED.';
const SCOPE =
  'The kitchen comes from the token: NOT_FOUND for another kitchen’s job or an unassigned one.';

/**
 * The kitchen board (contract kitchens.md §5.8): the signed-in kitchen's cooking jobs and
 * its steps. The contract skeleton of KIT-API-2: every route answers NOT_IMPLEMENTED until
 * its logic lands, which also adds the `kitchens` flag check (FEATURE_DISABLED, documented
 * already).
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.kitchenJobs.name)
@Controller('kitchen/jobs')
export class KitchenJobsController {
  @Get()
  @ApiOperation({
    operationId: 'kitchenListJobs',
    summary: 'The kitchen board',
    description: `Kitchen dashboard, the board (polled every 30 s): the kitchen’s jobs due from \`from\` to \`to\` (default today, at most 7 days) that are not cancelled, by \`dueAt\`, with how many are in each column. Not paged. ${UNTIL}`,
  })
  @ApiOkResponse({
    type: KitchenJobListResponseDto,
    description: 'The jobs and the column counts.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...KITCHEN_AUTH_ERRORS,
  )
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListKitchenJobsQueryDto,
  ): Promise<KitchenJobListResponseDto> {
    return notImplemented(TASK, user, query);
  }

  @Get('finished')
  @ApiOperation({
    operationId: 'kitchenListFinishedJobs',
    summary: 'The finished jobs',
    description: `Kitchen dashboard, «المنتهية»: the kitchen’s picked-up and cancelled jobs of the last 30 Riyadh days, newest first. Keyset paging: send \`nextCursor\` back as \`cursor\` until it is null; no total count. ${UNTIL}`,
  })
  @ApiOkResponse({ type: KitchenJobPageResponseDto, description: 'One page.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...KITCHEN_AUTH_ERRORS,
  )
  listFinished(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PageQueryDto,
  ): Promise<KitchenJobPageResponseDto> {
    return notImplemented(TASK, user, query);
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'kitchenGetJob',
    summary: 'One job',
    description: `Kitchen dashboard, a job card’s detail. ${SCOPE} ${UNTIL}`,
  })
  @ApiOkResponse({ type: KitchenJobResponseDto, description: 'The job.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...KITCHEN_AUTH_ERRORS,
  )
  read(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<KitchenJobResponseDto> {
    return notImplemented(TASK, user, params);
  }

  @Post(':id/received')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'kitchenMarkJobReceived',
    summary: 'Record the meat received',
    description: `Kitchen dashboard, «استلمت اللحم»: \`meat_sent\` → \`received\`. Repeating a step already made answers 200 with the job, unchanged. COOKING_JOB_TRANSITION_NOT_ALLOWED from another status (\`details: {status, action}\`). ${SCOPE} ${UNTIL}`,
  })
  @ApiOkResponse({
    type: KitchenJobResponseDto,
    description: 'The job as saved, as the next GET answers it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...KITCHEN_AUTH_ERRORS,
  )
  markJobReceived(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<KitchenJobResponseDto> {
    return notImplemented(TASK, user, params);
  }

  @Post(':id/cooking')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'kitchenStartJobCooking',
    summary: 'Start cooking',
    description: `Kitchen dashboard, «بدء الطبخ»: \`received\` → \`cooking\`. Repeating a step already made answers 200 with the job, unchanged. COOKING_JOB_TRANSITION_NOT_ALLOWED from another status (\`details: {status, action}\`). ${SCOPE} ${UNTIL}`,
  })
  @ApiOkResponse({
    type: KitchenJobResponseDto,
    description: 'The job as saved, as the next GET answers it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...KITCHEN_AUTH_ERRORS,
  )
  startJobCooking(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<KitchenJobResponseDto> {
    return notImplemented(TASK, user, params);
  }

  @Post(':id/start')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'kitchenReceiveAndStartJob',
    summary: 'Record the meat received and start cooking',
    description: `Kitchen dashboard, «استلمت اللحم — بدء الطبخ»: \`meat_sent\` → \`cooking\`, the meat received and cooking started at the same instant. Repeating a step already made answers 200 with the job, unchanged. COOKING_JOB_TRANSITION_NOT_ALLOWED from another status (\`details: {status, action}\`). ${SCOPE} ${UNTIL}`,
  })
  @ApiOkResponse({
    type: KitchenJobResponseDto,
    description: 'The job as saved, as the next GET answers it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...KITCHEN_AUTH_ERRORS,
  )
  receiveAndStartJob(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<KitchenJobResponseDto> {
    return notImplemented(TASK, user, params);
  }

  @Post(':id/ready')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'kitchenMarkJobReady',
    summary: 'Mark the job ready',
    description: `Kitchen dashboard, «جاهز»: \`cooking\` → \`ready\`; the order becomes ready and its shipment leaves from the kitchen. Repeating a step already made answers 200 with the job, unchanged. COOKING_JOB_TRANSITION_NOT_ALLOWED from another status (\`details: {status, action}\`). ${SCOPE} ${UNTIL}`,
  })
  @ApiOkResponse({
    type: KitchenJobResponseDto,
    description: 'The job as saved, as the next GET answers it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...KITCHEN_AUTH_ERRORS,
  )
  markJobReady(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<KitchenJobResponseDto> {
    return notImplemented(TASK, user, params);
  }

  @Post(':id/request-courier')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'kitchenRequestJobCourier',
    summary: 'Ask again for a courier',
    description: `Kitchen dashboard, «طلب المندوب»: on a \`ready\` job, asks operations again for a courier; no status change and no second shipment; repeat it as needed. COOKING_JOB_TRANSITION_NOT_ALLOWED from another status (\`details: {status, action}\`). ${SCOPE} ${UNTIL}`,
  })
  @ApiOkResponse({
    type: KitchenJobResponseDto,
    description: 'The job as saved, as the next GET answers it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...KITCHEN_AUTH_ERRORS,
  )
  requestJobCourier(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<KitchenJobResponseDto> {
    return notImplemented(TASK, user, params);
  }
}
