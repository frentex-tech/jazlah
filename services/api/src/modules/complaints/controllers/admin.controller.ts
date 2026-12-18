import {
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
import { notImplemented } from '@common/errors/not-implemented';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { AdminComplaintPageResponseDto } from '../dto/admin-complaint-page-response.dto';
import { AdminComplaintResponseDto } from '../dto/admin-complaint-response.dto';
import { AssignComplaintDto } from '../dto/assign-complaint.dto';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ListAdminComplaintsQueryDto } from '../dto/list-admin-complaints-query.dto';
import { RejectComplaintDto } from '../dto/reject-complaint.dto';
import { ResolveComplaintDto } from '../dto/resolve-complaint.dto';
import { UpdateComplaintDto } from '../dto/update-complaint.dto';

/**
 * The complaints queue (CAN-API-1). Every operation answers NOT_IMPLEMENTED (501) until its task lands; the shapes are the contract.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin')
@RequirePermission('complaints')
export class AdminComplaintsController {
  @Get('complaints')
  @ApiTags(API_TAGS.adminComplaints.name)
  @ApiOperation({
    operationId: 'adminListComplaints',
    summary: 'The complaints queue',
    description:
      'Admin dashboard, complaints: newest first, filtered. Until CAN-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: AdminComplaintPageResponseDto,
    description: 'One page.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listComplaints(
    @Query() query: ListAdminComplaintsQueryDto,
  ): Promise<AdminComplaintPageResponseDto> {
    return notImplemented('CAN-API-1', query);
  }

  @Get('complaints/:id')
  @ApiTags(API_TAGS.adminComplaints.name)
  @ApiOperation({
    operationId: 'adminGetComplaint',
    summary: 'A complaint',
    description:
      'Admin dashboard, complaint detail. Until CAN-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: AdminComplaintResponseDto,
    description: 'The complaint.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  getComplaint(
    @Param() params: IdParamDto,
  ): Promise<AdminComplaintResponseDto> {
    return notImplemented('CAN-API-1', params);
  }

  @Post('complaints/:id/resolve')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminComplaints.name)
  @ApiOperation({
    operationId: 'adminResolveComplaint',
    summary: 'Resolve a complaint',
    description:
      'Admin dashboard: resolves with the reply (the customer is notified) and an optional refund, to the card or the wallet. Audited. COMPLAINT_NOT_OPEN once resolved or rejected; REFUND_EXCEEDS_PAID above what can still be refunded. Until CAN-API-1 lands: NOT_IMPLEMENTED.',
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
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  resolveComplaint(
    @Param() params: IdParamDto,
    @Body() body: ResolveComplaintDto,
  ): Promise<AdminComplaintResponseDto> {
    return notImplemented('CAN-API-1', params, body);
  }

  @Post('complaints/:id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminComplaints.name)
  @ApiOperation({
    operationId: 'adminRejectComplaint',
    summary: 'Reject a complaint',
    description:
      'Admin dashboard: rejects with the reply (the customer is notified). Audited. COMPLAINT_NOT_OPEN once resolved or rejected. Until CAN-API-1 lands: NOT_IMPLEMENTED.',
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
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  rejectComplaint(
    @Param() params: IdParamDto,
    @Body() body: RejectComplaintDto,
  ): Promise<AdminComplaintResponseDto> {
    return notImplemented('CAN-API-1', params, body);
  }

  @Post('complaints/:id/assign')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminComplaints.name)
  @ApiOperation({
    operationId: 'adminAssignComplaint',
    summary: 'Assign a complaint',
    description:
      'Admin dashboard: who handles it; null unassigns. NOT_FOUND for an unknown complaint or staff user. Until CAN-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: AdminComplaintResponseDto,
    description: 'The complaint after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  assignComplaint(
    @Param() params: IdParamDto,
    @Body() body: AssignComplaintDto,
  ): Promise<AdminComplaintResponseDto> {
    return notImplemented('CAN-API-1', params, body);
  }

  @Patch('complaints/:id')
  @ApiTags(API_TAGS.adminComplaints.name)
  @ApiOperation({
    operationId: 'adminUpdateComplaint',
    summary: 'Escalate a complaint',
    description:
      'Admin dashboard, «تصعيد»: sets the priority. Until CAN-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: AdminComplaintResponseDto,
    description: 'The complaint after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  updateComplaint(
    @Param() params: IdParamDto,
    @Body() body: UpdateComplaintDto,
  ): Promise<AdminComplaintResponseDto> {
    return notImplemented('CAN-API-1', params, body);
  }
}
