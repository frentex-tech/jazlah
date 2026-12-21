import {
  Body,
  Controller,
  Get,
  Headers,
  Ip,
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
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import { resolveLanguage } from '@common/i18n/resolve-language';
import { FeatureFlagsService, RequireFeature } from '@modules/settings';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { AuditLogEntryDetailResponseDto } from '../dto/audit-log-entry-detail-response.dto';
import { AuditLogPageResponseDto } from '../dto/audit-log-page-response.dto';
import { CreateRoleDto } from '../dto/create-role.dto';
import { CreateStaffDto } from '../dto/create-staff.dto';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ListAuditLogQueryDto } from '../dto/list-audit-log-query.dto';
import { RolePageResponseDto } from '../dto/role-page-response.dto';
import { StaffPageQueryDto } from '../dto/staff-page-query.dto';
import { RoleResponseDto } from '../dto/role-response.dto';
import { StaffPageResponseDto } from '../dto/staff-page-response.dto';
import { StaffResponseDto } from '../dto/staff-response.dto';
import { UpdateRoleDto } from '../dto/update-role.dto';
import { UpdateStaffDto } from '../dto/update-staff.dto';
import { AuditLogService } from '../audit-log.service';
import { toStaffActor } from '../to-staff-actor';
import { StaffMembersService } from '../staff-members.service';
import { StaffRolesService } from '../staff-roles.service';

/**
 * Staff accounts, roles and the audit log (ADM-API-1). Adding staff, changing a role and
 * the roles routes are behind the `staffRoles` flag (FEATURE_DISABLED while it is off);
 * the staff list, deactivating someone and the audit log never are, so an owner can
 * always cut someone off and read the trail (QA2 A-21). Staff and roles need the area
 * `staff`, the audit log `audit`.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin')
@RequirePermission('staff')
export class AdminStaffController {
  constructor(
    private readonly staff: StaffMembersService,
    private readonly roles: StaffRolesService,
    private readonly auditLog: AuditLogService,
    private readonly flags: FeatureFlagsService,
  ) {}
  @Get('staff')
  @ApiTags(API_TAGS.adminStaff.name)
  @ApiOperation({
    operationId: 'adminListStaff',
    summary: 'Staff',
    description:
      'Admin dashboard, staff page: newest first. Area `staff`. Works whatever the `staffRoles` flag.',
  })
  @ApiOkResponse({ type: StaffPageResponseDto, description: 'One page.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.PERMISSION_DENIED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listStaff(@Query() query: StaffPageQueryDto): Promise<StaffPageResponseDto> {
    return this.staff.list(query);
  }

  @Post('staff')
  @RequireFeature('staffRoles')
  @ApiTags(API_TAGS.adminStaff.name)
  @ApiOperation({
    operationId: 'adminCreateStaff',
    summary: 'Add a staff member',
    description:
      'Admin dashboard, staff page: they sign in to the dashboard with their mobile and a code, as today. STAFF_ALREADY_EXISTS for a mobile that is already staff or an admin; ROLE_LOCKED when someone who is not an owner adds the mobile of an owner; STAFF_PHONE_IS_CUSTOMER for a customer’s mobile; NOT_FOUND for an unknown role. Audited. Area `staff`. PERMISSION_NOT_HELD when someone who is not an owner gives a role with an area they lack, or the owner role.',
  })
  @ApiCreatedResponse({
    type: StaffResponseDto,
    description: 'The staff member.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.STAFF_PHONE_IS_CUSTOMER,
    ErrorCode.STAFF_ALREADY_EXISTS,
    ErrorCode.ROLE_LOCKED,
    ErrorCode.PERMISSION_NOT_HELD,
    ErrorCode.PERMISSION_DENIED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  createStaff(
    @Body() body: CreateStaffDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
  ): Promise<StaffResponseDto> {
    return this.staff.create(body, toStaffActor(user, ip));
  }

  @Patch('staff/:id')
  @ApiTags(API_TAGS.adminStaff.name)
  @ApiOperation({
    operationId: 'adminUpdateStaff',
    summary: 'Change a staff member',
    description:
      'Admin dashboard: role, or deactivate (signs them out everywhere). FEATURE_DISABLED for a role change while `staffRoles` is off; deactivating works whatever the flag. STAFF_SELF_CHANGE for deactivating yourself, STAFF_SELF_ROLE_CHANGE for changing your own role; ROLE_LOCKED for demoting or deactivating the last active owner; STAFF_PHONE_IS_CUSTOMER for reactivating someone whose phone signed in to the customer app. Audited. Area `staff`. When the caller is not an owner: TARGET_ABOVE_YOU for changing or deactivating someone with an area they lack (or an owner); PERMISSION_NOT_HELD for giving a role with an area they lack.',
  })
  @ApiOkResponse({
    type: StaffResponseDto,
    description: 'The staff member after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.STAFF_SELF_CHANGE,
    ErrorCode.STAFF_SELF_ROLE_CHANGE,
    ErrorCode.STAFF_PHONE_IS_CUSTOMER,
    ErrorCode.ROLE_LOCKED,
    ErrorCode.PERMISSION_NOT_HELD,
    ErrorCode.TARGET_ABOVE_YOU,
    ErrorCode.PERMISSION_DENIED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async updateStaff(
    @Param() params: IdParamDto,
    @Body() body: UpdateStaffDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
  ): Promise<StaffResponseDto> {
    // Deactivating (or reactivating) works with the flag off; a role change does not.
    if (body.roleId !== undefined) {
      await this.flags.assertEnabled('staffRoles');
    }
    return this.staff.update(params.id, body, toStaffActor(user, ip));
  }

  @Get('roles')
  @RequireFeature('staffRoles')
  @ApiTags(API_TAGS.adminStaff.name)
  @ApiOperation({
    operationId: 'adminListRoles',
    summary: 'Roles',
    description:
      'Admin dashboard, roles page: the owner role first, then newest first. Area `staff`.',
  })
  @ApiOkResponse({ type: RolePageResponseDto, description: 'One page.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.PERMISSION_DENIED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listRoles(@Query() query: StaffPageQueryDto): Promise<RolePageResponseDto> {
    return this.roles.list(query);
  }

  @Post('roles')
  @RequireFeature('staffRoles')
  @ApiTags(API_TAGS.adminStaff.name)
  @ApiOperation({
    operationId: 'adminCreateRole',
    summary: 'Add a role',
    description:
      'Admin dashboard, roles page. Audited. Area `staff`. PERMISSION_NOT_HELD for an area the caller lacks (an owner gives any).',
  })
  @ApiCreatedResponse({ type: RoleResponseDto, description: 'The role.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.PERMISSION_NOT_HELD,
    ErrorCode.PERMISSION_DENIED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  createRole(
    @Body() body: CreateRoleDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
  ): Promise<RoleResponseDto> {
    return this.roles.create(body, toStaffActor(user, ip));
  }

  @Patch('roles/:id')
  @RequireFeature('staffRoles')
  @ApiTags(API_TAGS.adminStaff.name)
  @ApiOperation({
    operationId: 'adminUpdateRole',
    summary: 'Change a role',
    description:
      'Admin dashboard, roles page: applies to its staff from their next request. ROLE_LOCKED for the owner role. Audited. Area `staff`. ROLE_SELF_CHANGE for the caller’s own role; TARGET_ABOVE_YOU when the role holds an area the caller lacks (no renaming or cutting it down); PERMISSION_NOT_HELD when it would get one (an owner changes any).',
  })
  @ApiOkResponse({ type: RoleResponseDto, description: 'The role after it.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.ROLE_LOCKED,
    ErrorCode.ROLE_SELF_CHANGE,
    ErrorCode.PERMISSION_NOT_HELD,
    ErrorCode.TARGET_ABOVE_YOU,
    ErrorCode.PERMISSION_DENIED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  updateRole(
    @Param() params: IdParamDto,
    @Body() body: UpdateRoleDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
  ): Promise<RoleResponseDto> {
    return this.roles.update(params.id, body, toStaffActor(user, ip));
  }

  @Get('audit-log')
  @RequirePermission('audit')
  @ApiTags(API_TAGS.adminAuditLog.name)
  @ApiOperation({
    operationId: 'adminListAuditLog',
    summary: 'The audit log',
    description:
      'Admin dashboard, audit log page: every audited action, newest first, filtered. Area `audit`.',
  })
  @ApiOkResponse({ type: AuditLogPageResponseDto, description: 'One page.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.PERMISSION_DENIED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listAuditLog(
    @Query() query: ListAuditLogQueryDto,
  ): Promise<AuditLogPageResponseDto> {
    return this.auditLog.list(query);
  }

  @Get('audit-log/:id')
  @RequirePermission('audit')
  @ApiTags(API_TAGS.adminAuditLog.name)
  @ApiOperation({
    operationId: 'adminGetAuditLogEntry',
    summary: 'An audit log entry',
    description:
      'Admin dashboard, audit entry: with the fields before and after, or null for entries recorded without a snapshot. Area `audit`.',
  })
  @ApiOkResponse({
    type: AuditLogEntryDetailResponseDto,
    description: 'The entry.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.PERMISSION_DENIED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  getAuditLogEntry(
    @Param() params: IdParamDto,
    @Headers('accept-language') language: string | undefined,
  ): Promise<AuditLogEntryDetailResponseDto> {
    return this.auditLog.get(params.id, resolveLanguage(language));
  }
}
