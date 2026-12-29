import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Put,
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
import { VENDOR_AUTH_ERRORS } from '@common/decorators/vendor-auth-errors.constants';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { RequireFeature } from '@modules/settings';
import { DeleteVisitOverrideUseCase } from '../../application/delete-visit-override.use-case';
import { GetVendorVisitCalendarUseCase } from '../../application/get-vendor-visit-calendar.use-case';
import { GetVendorVisitSettingsUseCase } from '../../application/get-vendor-visit-settings.use-case';
import { GetVisitOverridesUseCase } from '../../application/get-visit-overrides.use-case';
import { SetVisitOverrideUseCase } from '../../application/set-visit-override.use-case';
import { UpdateVendorVisitSettingsUseCase } from '../../application/update-vendor-visit-settings.use-case';
import { UpdateVendorVisitSettingsDto } from '../dto/update-vendor-visit-settings.dto';
import { VendorVisitCalendarQueryDto } from '../dto/vendor-visit-calendar-query.dto';
import { VendorVisitCalendarResponseDto } from '../dto/vendor-visit-calendar-response.dto';
import { VendorVisitOverridesResponseDto } from '../dto/vendor-visit-overrides-response.dto';
import { VendorVisitSettingsResponseDto } from '../dto/vendor-visit-settings-response.dto';
import { VisitDateParamDto } from '../dto/visit-date-param.dto';
import { VisitOverrideDto } from '../dto/visit-override.dto';
import { VisitWeekdayParamDto } from '../dto/visit-weekday-param.dto';
import { toVendorVisitCalendarResponse } from '../to-vendor-visit-calendar-response';
import { toVendorVisitOverridesResponse } from '../to-vendor-visit-overrides-response';
import { toVendorVisitSettingsResponse } from '../to-vendor-visit-settings-response';
import { toVisitFarmChange } from '../to-visit-farm-change';
import { toVisitSlot } from '../to-visit-slot';

function vendorOf(user: AuthenticatedUser): string {
  if (user.organisationId === null) throw new AppError(ErrorCode.FORBIDDEN);
  return user.organisationId;
}

const NOT_ENABLED_ERRORS = [
  ErrorCode.FEATURE_DISABLED,
  ErrorCode.VISITS_NOT_ENABLED,
  ErrorCode.SERVICE_UNAVAILABLE,
  ...VENDOR_AUTH_ERRORS,
] as const;

/**
 * The store's visit setup (VIS-API-1, visits.md §5.3), its own store from the token,
 * behind the `visits` flag: the settings (readable while the admin keeps visits off),
 * the weekday and date overrides and the calendar (403 VISITS_NOT_ENABLED then).
 * Override writes are audited and never touch bookings (D4).
 */
@ApiTags(API_TAGS.vendorVisits.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('visits')
@Controller('vendor')
export class VendorVisitSettingsController {
  constructor(
    private readonly getSettingsUseCase: GetVendorVisitSettingsUseCase,
    private readonly updateSettingsUseCase: UpdateVendorVisitSettingsUseCase,
    private readonly getOverridesUseCase: GetVisitOverridesUseCase,
    private readonly setOverrideUseCase: SetVisitOverrideUseCase,
    private readonly deleteOverrideUseCase: DeleteVisitOverrideUseCase,
    private readonly calendarUseCase: GetVendorVisitCalendarUseCase,
  ) {}

  @Get('visit-settings')
  @ApiOperation({
    operationId: 'vendorGetVisitSettings',
    summary: 'The store’s visit settings',
    description:
      'Vendor dashboard, «الزيارات» → settings: the admin’s switch, the fee, the credit, the farm and whether customers see the store now. Answers also while the admin keeps visits off, so the dashboard can say why.',
  })
  @ApiOkResponse({
    type: VendorVisitSettingsResponseDto,
    description: 'The settings.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_FOUND,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...VENDOR_AUTH_ERRORS,
  )
  async getSettings(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<VendorVisitSettingsResponseDto> {
    return toVendorVisitSettingsResponse(
      await this.getSettingsUseCase.execute(vendorOf(user)),
    );
  }

  @Put('visit-settings')
  @ApiOperation({
    operationId: 'vendorUpdateVisitSettings',
    summary: 'Replace the store’s visit settings',
    description:
      'Vendor dashboard, «الزيارات» → settings: the fee, the credit and the farm, every field required; a null farm takes the store off the public list; `farm.instructions` left out stay. VISITS_NOT_ENABLED unless the admin turned visits on.',
  })
  @ApiOkResponse({
    type: VendorVisitSettingsResponseDto,
    description: 'The settings as saved, the same as the next GET.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ...NOT_ENABLED_ERRORS,
  )
  async updateSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UpdateVendorVisitSettingsDto,
  ): Promise<VendorVisitSettingsResponseDto> {
    return toVendorVisitSettingsResponse(
      await this.updateSettingsUseCase.execute(vendorOf(user), {
        visitFeeHalalas: body.visitFeeHalalas,
        feeCreditAvailable: body.feeCreditAvailable,
        farm: toVisitFarmChange(body.farm),
      }),
    );
  }

  @Get('visit-slots/overrides')
  @ApiOperation({
    operationId: 'vendorGetVisitOverrides',
    summary: 'The store’s slot overrides',
    description:
      'Vendor dashboard, «الزيارات» → slots: the weekday overrides, the date overrides from today on (with the bookings each keeps) and the admin template a weekday without an override uses. VISITS_NOT_ENABLED unless the admin turned visits on.',
  })
  @ApiOkResponse({
    type: VendorVisitOverridesResponseDto,
    description: 'The overrides.',
  })
  @ApiErrorResponses(...NOT_ENABLED_ERRORS)
  async getOverrides(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<VendorVisitOverridesResponseDto> {
    return toVendorVisitOverridesResponse(
      await this.getOverridesUseCase.execute(vendorOf(user)),
    );
  }

  @Put('visit-slots/weekdays/:weekday')
  @ApiOperation({
    operationId: 'vendorSetVisitWeekdayOverride',
    summary: 'Set a weekday’s slots',
    description:
      'Vendor dashboard, «الزيارات» → slots: sets or replaces the weekday’s override (closed, or its own slots). Bookings already made stay. Audited. VALIDATION_FAILED on `slots` for a list breaking the slot rules; VISITS_NOT_ENABLED unless the admin turned visits on.',
  })
  @ApiOkResponse({
    type: VendorVisitOverridesResponseDto,
    description: 'The overrides after the change, the same as the next GET.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.TRANSACTION_CONFLICT,
    ...NOT_ENABLED_ERRORS,
  )
  async setWeekday(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: VisitWeekdayParamDto,
    @Body() body: VisitOverrideDto,
  ): Promise<VendorVisitOverridesResponseDto> {
    return toVendorVisitOverridesResponse(
      await this.setOverrideUseCase.execute(
        user.userId,
        vendorOf(user),
        { weekday: params.weekday, date: null },
        { closed: body.closed, slots: body.slots.map(toVisitSlot) },
      ),
    );
  }

  @Delete('visit-slots/weekdays/:weekday')
  @ApiOperation({
    operationId: 'vendorDeleteVisitWeekdayOverride',
    summary: 'Reset a weekday to the default',
    description:
      'Vendor dashboard, «الزيارات» → slots: the weekday goes back to the admin default. Bookings already made stay. Audited. VISITS_NOT_ENABLED unless the admin turned visits on.',
  })
  @ApiOkResponse({
    type: VendorVisitOverridesResponseDto,
    description: 'The overrides after the change, the same as the next GET.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.TRANSACTION_CONFLICT,
    ...NOT_ENABLED_ERRORS,
  )
  async deleteWeekday(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: VisitWeekdayParamDto,
  ): Promise<VendorVisitOverridesResponseDto> {
    return toVendorVisitOverridesResponse(
      await this.deleteOverrideUseCase.execute(user.userId, vendorOf(user), {
        weekday: params.weekday,
        date: null,
      }),
    );
  }

  @Put('visit-slots/dates/:date')
  @ApiOperation({
    operationId: 'vendorSetVisitDateOverride',
    summary: 'Set a date’s slots',
    description:
      'Vendor dashboard, «الزيارات» → calendar: sets or replaces one day’s override (closed, or its own slots), today up to the booking horizon (VALIDATION_FAILED on `date`, `dateRange`). Bookings already made stay, counted in `keptBookings`. Audited. VALIDATION_FAILED on `slots` for a list breaking the slot rules; VISITS_NOT_ENABLED unless the admin turned visits on.',
  })
  @ApiOkResponse({
    type: VendorVisitOverridesResponseDto,
    description: 'The overrides after the change, the same as the next GET.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.TRANSACTION_CONFLICT,
    ...NOT_ENABLED_ERRORS,
  )
  async setDate(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: VisitDateParamDto,
    @Body() body: VisitOverrideDto,
  ): Promise<VendorVisitOverridesResponseDto> {
    return toVendorVisitOverridesResponse(
      await this.setOverrideUseCase.execute(
        user.userId,
        vendorOf(user),
        { weekday: null, date: params.date },
        { closed: body.closed, slots: body.slots.map(toVisitSlot) },
      ),
    );
  }

  @Delete('visit-slots/dates/:date')
  @ApiOperation({
    operationId: 'vendorDeleteVisitDateOverride',
    summary: 'Reset a date',
    description:
      'Vendor dashboard, «الزيارات» → calendar: the day goes back to its weekday’s slots. Bookings already made stay. Audited. VISITS_NOT_ENABLED unless the admin turned visits on.',
  })
  @ApiOkResponse({
    type: VendorVisitOverridesResponseDto,
    description: 'The overrides after the change, the same as the next GET.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.TRANSACTION_CONFLICT,
    ...NOT_ENABLED_ERRORS,
  )
  async deleteDate(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: VisitDateParamDto,
  ): Promise<VendorVisitOverridesResponseDto> {
    return toVendorVisitOverridesResponse(
      await this.deleteOverrideUseCase.execute(user.userId, vendorOf(user), {
        weekday: null,
        date: params.date,
      }),
    );
  }

  @Get('visit-slots')
  @ApiOperation({
    operationId: 'vendorGetVisitCalendar',
    summary: 'The store’s visit calendar',
    description:
      'Vendor dashboard, «الزيارات» → calendar: each day from `from` to `to` (at most 31, the past allowed) with where its slots come from, the seats taken and left, the kept bookings and the confirmed bookings. VISITS_NOT_ENABLED unless the admin turned visits on.',
  })
  @ApiOkResponse({
    type: VendorVisitCalendarResponseDto,
    description: 'The days.',
  })
  @ApiErrorResponses(ErrorCode.VALIDATION_FAILED, ...NOT_ENABLED_ERRORS)
  async calendar(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: VendorVisitCalendarQueryDto,
  ): Promise<VendorVisitCalendarResponseDto> {
    return toVendorVisitCalendarResponse(
      await this.calendarUseCase.execute(vendorOf(user), query.from, query.to),
    );
  }
}
