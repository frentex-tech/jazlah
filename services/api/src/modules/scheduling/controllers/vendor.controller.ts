import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { organisationOf } from '@common/auth/organisation-of';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { VENDOR_AUTH_ERRORS } from '@common/decorators/vendor-auth-errors.constants';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { SetVendorScheduleDayDto } from '../dto/set-vendor-schedule-day.dto';
import { SetVendorScheduleDto } from '../dto/set-vendor-schedule.dto';
import { VendorScheduleDateParamDto } from '../dto/vendor-schedule-date-param.dto';
import { VendorScheduleResponseDto } from '../dto/vendor-schedule-response.dto';
import { VendorScheduleService } from '../vendor-schedule.service';

/** The signed-in vendor’s own working days (`VendorScheduleService`). */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.vendorSchedule.name)
@Controller('vendor/schedule')
export class VendorScheduleController {
  constructor(private readonly schedule: VendorScheduleService) {}

  @Get()
  @ApiOperation({
    operationId: 'vendorGetSchedule',
    summary: 'The store’s schedule',
    description:
      'Vendor dashboard, schedule: the weekdays the store does not work, the orders it takes a day, and every day of the booking horizon with whether it is open and what is booked. The store comes from the token.',
  })
  @ApiOkResponse({
    type: VendorScheduleResponseDto,
    description: 'The schedule.',
  })
  @ApiErrorResponses(ErrorCode.SERVICE_UNAVAILABLE, ...VENDOR_AUTH_ERRORS)
  get(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<VendorScheduleResponseDto> {
    return this.schedule.scheduleOf(organisationOf(user));
  }

  @Put()
  @ApiOperation({
    operationId: 'vendorSetSchedule',
    summary: 'Set the store’s week',
    description:
      'Vendor dashboard, schedule: replaces the weekdays off and the orders a day. Customers see it at once; orders already booked and days set by themselves stay. `ordersPerDay` above `maxOrdersPerDay`: VALIDATION_FAILED `max`. Audited.',
  })
  @ApiOkResponse({
    type: VendorScheduleResponseDto,
    description: 'The schedule after the change.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...VENDOR_AUTH_ERRORS,
  )
  setWeek(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: SetVendorScheduleDto,
  ): Promise<VendorScheduleResponseDto> {
    return this.schedule.setWeek(organisationOf(user), body, user.userId);
  }

  @Put('days/:date')
  @ApiOperation({
    operationId: 'vendorSetScheduleDay',
    summary: 'Open or close one day',
    description:
      'Vendor dashboard, schedule: one day against the week, such as a holiday; set back to what the week says, it follows the week again. Orders already booked stay. A day before today or past the booking horizon: VALIDATION_FAILED `withinHorizon` on `date`. Audited.',
  })
  @ApiOkResponse({
    type: VendorScheduleResponseDto,
    description: 'The schedule after the change.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...VENDOR_AUTH_ERRORS,
  )
  setDay(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: VendorScheduleDateParamDto,
    @Body() body: SetVendorScheduleDayDto,
  ): Promise<VendorScheduleResponseDto> {
    return this.schedule.setDay(
      organisationOf(user),
      params.date,
      body.isOpen,
      user.userId,
    );
  }
}
