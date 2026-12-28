import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { Body, Controller, Get, Param, Put, Query } from '@nestjs/common';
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
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { GetAdminVisitSettingsUseCase } from '../../application/get-admin-visit-settings.use-case';
import { ListAdminVisitVendorsUseCase } from '../../application/list-admin-visit-vendors.use-case';
import { UpdateAdminVendorVisitsUseCase } from '../../application/update-admin-vendor-visits.use-case';
import { UpdateAdminVisitSettingsUseCase } from '../../application/update-admin-visit-settings.use-case';
import { mapVisitWeek } from '../../domain/map-visit-week';
import { AdminVisitSettingsResponseDto } from '../dto/admin-visit-settings-response.dto';
import { AdminVisitVendorPageResponseDto } from '../dto/admin-visit-vendor-page-response.dto';
import { ListAdminVisitVendorsQueryDto } from '../dto/list-admin-visit-vendors-query.dto';
import { UpdateAdminVendorVisitsDto } from '../dto/update-admin-vendor-visits.dto';
import { UpdateAdminVisitSettingsDto } from '../dto/update-admin-visit-settings.dto';
import { VendorVisitSettingsResponseDto } from '../dto/vendor-visit-settings-response.dto';
import { toAdminVisitSettingsResponse } from '../to-admin-visit-settings-response';
import { toAdminVisitVendorResponse } from '../to-admin-visit-vendor-response';
import { toVendorVisitSettingsResponse } from '../to-vendor-visit-settings-response';
import { toVisitFarmChange } from '../to-visit-farm-change';
import { toVisitSlot } from '../to-visit-slot';

/**
 * The visit setup as admins run it (VIS-API-1, visits.md §5.4), staff area `settings`:
 * the settings, the vendors' visit fields and each vendor's switch. Open while the
 * `visits` flag is off, so the admin can set things up before launch.
 */
@ApiTags(API_TAGS.adminVisits.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin')
export class AdminVisitSettingsController {
  constructor(
    private readonly getSettingsUseCase: GetAdminVisitSettingsUseCase,
    private readonly updateSettingsUseCase: UpdateAdminVisitSettingsUseCase,
    private readonly listVendorsUseCase: ListAdminVisitVendorsUseCase,
    private readonly updateVendorUseCase: UpdateAdminVendorVisitsUseCase,
  ) {}

  @Get('visits/settings')
  @RequirePermission('settings')
  @ApiOperation({
    operationId: 'adminGetVisitSettings',
    summary: 'The visit settings',
    description:
      'Admin dashboard, visits settings: the default slots per weekday, the most visitors per booking, the booking horizon, the lead time and the deposit window (#167). Open while the `visits` flag is off.',
  })
  @ApiOkResponse({
    type: AdminVisitSettingsResponseDto,
    description: 'The settings.',
  })
  @ApiErrorResponses(ErrorCode.SERVICE_UNAVAILABLE, ...ADMIN_AUTH_ERRORS)
  async getSettings(): Promise<AdminVisitSettingsResponseDto> {
    return toAdminVisitSettingsResponse(
      await this.getSettingsUseCase.execute(),
    );
  }

  @Put('visits/settings')
  @RequirePermission('settings')
  @ApiOperation({
    operationId: 'adminUpdateVisitSettings',
    summary: 'Replace the visit settings',
    description:
      'Admin dashboard, visits settings: a full replace, applied to the next slot read and booking; bookings already made stay as they are. Recorded in the audit log. VALIDATION_FAILED on `defaultSlots.<weekday>` for a list breaking the slot rules. Open while the `visits` flag is off.',
  })
  @ApiOkResponse({
    type: AdminVisitSettingsResponseDto,
    description: 'The settings as saved, the same as the next GET.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async updateSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UpdateAdminVisitSettingsDto,
  ): Promise<AdminVisitSettingsResponseDto> {
    const saved = await this.updateSettingsUseCase.execute(user.userId, {
      defaultSlots: mapVisitWeek((weekday) =>
        body.defaultSlots[weekday].map(toVisitSlot),
      ),
      maxVisitorsPerBooking: body.maxVisitorsPerBooking,
      bookingHorizonDays: body.bookingHorizonDays,
      minLeadMinutes: body.minLeadMinutes,
      depositPayHours: body.depositPayHours,
    });
    return toAdminVisitSettingsResponse(saved);
  }

  @Get('visits/vendors')
  // Read-only for orders staff too (as GET /admin/dishes is for catalog or kitchens).
  @RequirePermission('settings', 'orders')
  @ApiOperation({
    operationId: 'adminListVisitVendors',
    summary: 'Vendors and their visits',
    description:
      'Admin dashboard, visits → vendors: every vendor with its visit switch, fee, credit, farm and whether customers see it now; platform first, then by Arabic name. `visitsEnabled` narrows it. Open while the `visits` flag is off.',
  })
  @ApiOkResponse({
    type: AdminVisitVendorPageResponseDto,
    description: 'One page of vendors.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async listVendors(
    @Query() query: ListAdminVisitVendorsQueryDto,
  ): Promise<AdminVisitVendorPageResponseDto> {
    const page = await this.listVendorsUseCase.execute(
      query.visitsEnabled ?? null,
      toPageRequest(query),
    );
    return {
      items: page.items.map(toAdminVisitVendorResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Put('vendors/:id/visits')
  @RequirePermission('settings')
  @ApiOperation({
    operationId: 'adminUpdateVendorVisits',
    summary: 'Switch a vendor’s visits',
    description:
      'Admin dashboard, visits → vendors: turns visits on or off for a vendor, and may set its fee, credit and farm (the platform store has no vendor to do it); a field left out stays. Bookings already made stay. Recorded in the audit log. NOT_FOUND for an unknown vendor. Open while the `visits` flag is off.',
  })
  @ApiOkResponse({
    type: VendorVisitSettingsResponseDto,
    description: 'The vendor’s visit settings as saved.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async updateVendor(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: UpdateAdminVendorVisitsDto,
  ): Promise<VendorVisitSettingsResponseDto> {
    const saved = await this.updateVendorUseCase.execute(
      user.userId,
      params.id,
      {
        visitsEnabled: body.visitsEnabled,
        visitFeeHalalas: body.visitFeeHalalas,
        feeCreditAvailable: body.feeCreditAvailable,
        ...(body.farm === undefined
          ? {}
          : { farm: toVisitFarmChange(body.farm) }),
      },
    );
    return toVendorVisitSettingsResponse(saved);
  }
}
