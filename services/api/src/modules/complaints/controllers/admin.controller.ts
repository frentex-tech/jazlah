import {
  Headers,
  Ip,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { resolveLanguage } from '@common/i18n/resolve-language';
import { RequireFeature } from '@modules/settings';
import { AdminComplaintsService } from '../admin-complaints.service';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { AdminComplaintPageResponseDto } from '../dto/admin-complaint-page-response.dto';
import { AdminComplaintResponseDto } from '../dto/admin-complaint-response.dto';
import { AssignComplaintDto } from '../dto/assign-complaint.dto';
import { ComplaintAssigneeResponseDto } from '../dto/complaint-assignee-response.dto';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ListAdminComplaintsQueryDto } from '../dto/list-admin-complaints-query.dto';
import { RejectComplaintDto } from '../dto/reject-complaint.dto';
import { ResolveComplaintDto } from '../dto/resolve-complaint.dto';
import { UpdateComplaintDto } from '../dto/update-complaint.dto';

/** The complaints queue of the admin dashboard (CAN-API-1), behind the `complaints` flag; area `complaints`. */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin')
@RequirePermission('complaints')
@RequireFeature('complaints')
export class AdminComplaintsController {
  constructor(private readonly complaints: AdminComplaintsService) {}

  @Get('complaints')
  @ApiTags(API_TAGS.adminComplaints.name)
  @ApiOperation({
    operationId: 'adminListComplaints',
    summary: 'The complaints queue',
    description: 'Admin dashboard, complaints: newest first, filtered.',
  })
  @ApiOkResponse({
    type: AdminComplaintPageResponseDto,
    description: 'One page.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listComplaints(
    @Query() query: ListAdminComplaintsQueryDto,
    @Headers('accept-language') language: string | undefined,
  ): Promise<AdminComplaintPageResponseDto> {
    return this.complaints.list(query, resolveLanguage(language));
  }

  // Before `complaints/:id`, which would take `assignees` for an id.
  @Get('complaints/assignees')
  @ApiTags(API_TAGS.adminComplaints.name)
  @ApiOperation({
    operationId: 'adminListComplaintAssignees',
    summary: 'Who a complaint can be assigned to',
    description:
      'Admin dashboard, complaint detail: the assignee picker, for anyone with the `complaints` area (the staff list needs `staff`). The active staff whose role is an owner or holds `complaints`, by name; id and name only.',
  })
  @ApiOkResponse({
    type: ComplaintAssigneeResponseDto,
    isArray: true,
    description: 'Every assignee, by name (not paged).',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listAssignees(): Promise<ComplaintAssigneeResponseDto[]> {
    return this.complaints.assignees();
  }

  @Get('complaints/:id')
  @ApiTags(API_TAGS.adminComplaints.name)
  @ApiOperation({
    operationId: 'adminGetComplaint',
    summary: 'A complaint',
    description: 'Admin dashboard, complaint detail.',
  })
  @ApiOkResponse({
    type: AdminComplaintResponseDto,
    description: 'The complaint.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  getComplaint(
    @Param() params: IdParamDto,
    @Headers('accept-language') language: string | undefined,
  ): Promise<AdminComplaintResponseDto> {
    return this.complaints.get(params.id, resolveLanguage(language));
  }

  @Post('complaints/:id/resolve')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminComplaints.name)
  @ApiOperation({
    operationId: 'adminResolveComplaint',
    summary: 'Resolve a complaint',
    description:
      'Admin dashboard: resolves with the reply (the customer is notified) and an optional refund, to the card or the wallet. Audited. COMPLAINT_NOT_OPEN once resolved or rejected; REFUND_EXCEEDS_PAID above what can still be refunded.',
  })
  @ApiOkResponse({
    type: AdminComplaintResponseDto,
    description: 'The complaint after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.COMPLAINT_NOT_OPEN,
    ErrorCode.REFUND_EXCEEDS_PAID,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  resolveComplaint(
    @Param() params: IdParamDto,
    @Body() body: ResolveComplaintDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
    @Headers('accept-language') language: string | undefined,
  ): Promise<AdminComplaintResponseDto> {
    return this.complaints.resolve(
      params.id,
      body,
      { userId: user.userId, ip: ip ?? null },
      resolveLanguage(language),
    );
  }

  @Post('complaints/:id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminComplaints.name)
  @ApiOperation({
    operationId: 'adminRejectComplaint',
    summary: 'Reject a complaint',
    description:
      'Admin dashboard: rejects with the reply (the customer is notified). Audited. COMPLAINT_NOT_OPEN once resolved or rejected.',
  })
  @ApiOkResponse({
    type: AdminComplaintResponseDto,
    description: 'The complaint after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.COMPLAINT_NOT_OPEN,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  rejectComplaint(
    @Param() params: IdParamDto,
    @Body() body: RejectComplaintDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
    @Headers('accept-language') language: string | undefined,
  ): Promise<AdminComplaintResponseDto> {
    return this.complaints.reject(
      params.id,
      body,
      { userId: user.userId, ip: ip ?? null },
      resolveLanguage(language),
    );
  }

  @Post('complaints/:id/assign')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminComplaints.name)
  @ApiOperation({
    operationId: 'adminAssignComplaint',
    summary: 'Assign a complaint',
    description:
      'Admin dashboard: who handles it; null unassigns. NOT_FOUND for an unknown complaint or staff user, COMPLAINT_ASSIGNEE_NOT_ALLOWED for staff who cannot open complaints. The audit entry names the assignees; their ids are in its metadata.',
  })
  @ApiOkResponse({
    type: AdminComplaintResponseDto,
    description: 'The complaint after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.COMPLAINT_ASSIGNEE_NOT_ALLOWED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  assignComplaint(
    @Param() params: IdParamDto,
    @Body() body: AssignComplaintDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
    @Headers('accept-language') language: string | undefined,
  ): Promise<AdminComplaintResponseDto> {
    return this.complaints.assign(
      params.id,
      body.staffUserId,
      { userId: user.userId, ip: ip ?? null },
      resolveLanguage(language),
    );
  }

  @Patch('complaints/:id')
  @ApiTags(API_TAGS.adminComplaints.name)
  @ApiOperation({
    operationId: 'adminUpdateComplaint',
    summary: 'Escalate a complaint',
    description: 'Admin dashboard, «تصعيد»: sets the priority.',
  })
  @ApiOkResponse({
    type: AdminComplaintResponseDto,
    description: 'The complaint after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  updateComplaint(
    @Param() params: IdParamDto,
    @Body() body: UpdateComplaintDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
    @Headers('accept-language') language: string | undefined,
  ): Promise<AdminComplaintResponseDto> {
    return this.complaints.prioritise(
      params.id,
      body.priority,
      { userId: user.userId, ip: ip ?? null },
      resolveLanguage(language),
    );
  }
}
