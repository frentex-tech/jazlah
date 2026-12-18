import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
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
import { AuditLogEntryDetailResponseDto } from '../dto/audit-log-entry-detail-response.dto';
import { AuditLogPageResponseDto } from '../dto/audit-log-page-response.dto';
import { CreateRoleDto } from '../dto/create-role.dto';
import { CreateStaffDto } from '../dto/create-staff.dto';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ListAuditLogQueryDto } from '../dto/list-audit-log-query.dto';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { RolePageResponseDto } from '../dto/role-page-response.dto';
import { RoleResponseDto } from '../dto/role-response.dto';
import { StaffPageResponseDto } from '../dto/staff-page-response.dto';
import { StaffResponseDto } from '../dto/staff-response.dto';
import { UpdateRoleDto } from '../dto/update-role.dto';
import { UpdateStaffDto } from '../dto/update-staff.dto';

/**
 * Staff accounts, roles and the audit log (ADM-API-1). Every operation answers NOT_IMPLEMENTED (501) until its task lands; the shapes are the contract.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin')
export class AdminStaffController {
  @Get('staff')
  @ApiTags(API_TAGS.adminStaff.name)
  @ApiOperation({
    operationId: 'adminListStaff',
    summary: 'Staff',
    description:
      'Admin dashboard, staff page: newest first. Area `staff`. Until ADM-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({ type: StaffPageResponseDto, description: 'One page.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.PERMISSION_DENIED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listStaff(@Query() query: PageQueryDto): Promise<StaffPageResponseDto> {
    return notImplemented('ADM-API-1', query);
  }

  @Post('staff')
  @ApiTags(API_TAGS.adminStaff.name)
  @ApiOperation({
    operationId: 'adminCreateStaff',
    summary: 'Add a staff member',
    description:
      'Admin dashboard, staff page: they sign in to the dashboard with their mobile and a code, as today. STAFF_ALREADY_EXISTS for a mobile that is already staff; NOT_FOUND for an unknown role. Audited. Area `staff`. Until ADM-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiCreatedResponse({
    type: StaffResponseDto,
    description: 'The staff member.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.STAFF_ALREADY_EXISTS,
    ErrorCode.PERMISSION_DENIED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  createStaff(@Body() body: CreateStaffDto): Promise<StaffResponseDto> {
    return notImplemented('ADM-API-1', body);
  }

  @Patch('staff/:id')
  @ApiTags(API_TAGS.adminStaff.name)
  @ApiOperation({
    operationId: 'adminUpdateStaff',
    summary: 'Change a staff member',
    description:
      'Admin dashboard: role, or deactivate (signs them out everywhere). STAFF_SELF_CHANGE for deactivating yourself; ROLE_LOCKED for demoting or deactivating the last active owner. Audited. Area `staff`. Until ADM-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: StaffResponseDto,
    description: 'The staff member after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.STAFF_SELF_CHANGE,
    ErrorCode.ROLE_LOCKED,
    ErrorCode.PERMISSION_DENIED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  updateStaff(
    @Param() params: IdParamDto,
    @Body() body: UpdateStaffDto,
  ): Promise<StaffResponseDto> {
    return notImplemented('ADM-API-1', params, body);
  }

  @Get('roles')
  @ApiTags(API_TAGS.adminStaff.name)
  @ApiOperation({
    operationId: 'adminListRoles',
    summary: 'Roles',
    description:
      'Admin dashboard, roles page: the owner role first, then newest first. Area `staff`. Until ADM-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({ type: RolePageResponseDto, description: 'One page.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.PERMISSION_DENIED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listRoles(@Query() query: PageQueryDto): Promise<RolePageResponseDto> {
    return notImplemented('ADM-API-1', query);
  }

  @Post('roles')
  @ApiTags(API_TAGS.adminStaff.name)
  @ApiOperation({
    operationId: 'adminCreateRole',
    summary: 'Add a role',
    description:
      'Admin dashboard, roles page. Audited. Area `staff`. Until ADM-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiCreatedResponse({ type: RoleResponseDto, description: 'The role.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.PERMISSION_DENIED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  createRole(@Body() body: CreateRoleDto): Promise<RoleResponseDto> {
    return notImplemented('ADM-API-1', body);
  }

  @Patch('roles/:id')
  @ApiTags(API_TAGS.adminStaff.name)
  @ApiOperation({
    operationId: 'adminUpdateRole',
    summary: 'Change a role',
    description:
      'Admin dashboard, roles page: applies to its staff from their next request. ROLE_LOCKED for the owner role. Audited. Area `staff`. Until ADM-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({ type: RoleResponseDto, description: 'The role after it.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.ROLE_LOCKED,
    ErrorCode.PERMISSION_DENIED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  updateRole(
    @Param() params: IdParamDto,
    @Body() body: UpdateRoleDto,
  ): Promise<RoleResponseDto> {
    return notImplemented('ADM-API-1', params, body);
  }

  @Get('audit-log')
  @ApiTags(API_TAGS.adminAuditLog.name)
  @ApiOperation({
    operationId: 'adminListAuditLog',
    summary: 'The audit log',
    description:
      'Admin dashboard, audit log page: every audited action, newest first, filtered. Area `audit`. Until ADM-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({ type: AuditLogPageResponseDto, description: 'One page.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.PERMISSION_DENIED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listAuditLog(
    @Query() query: ListAuditLogQueryDto,
  ): Promise<AuditLogPageResponseDto> {
    return notImplemented('ADM-API-1', query);
  }

  @Get('audit-log/:id')
  @ApiTags(API_TAGS.adminAuditLog.name)
  @ApiOperation({
    operationId: 'adminGetAuditLogEntry',
    summary: 'An audit log entry',
    description:
      'Admin dashboard, audit entry: with the fields before and after, or null for entries recorded without a snapshot. Area `audit`. Until ADM-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: AuditLogEntryDetailResponseDto,
    description: 'The entry.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.PERMISSION_DENIED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  getAuditLogEntry(
    @Param() params: IdParamDto,
  ): Promise<AuditLogEntryDetailResponseDto> {
    return notImplemented('ADM-API-1', params);
  }
}
