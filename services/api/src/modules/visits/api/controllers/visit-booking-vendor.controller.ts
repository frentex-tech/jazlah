import { API_TAGS } from '@infra/api-docs/api-tags.constants';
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
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { organisationOf } from '@common/auth/organisation-of';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { VENDOR_AUTH_ERRORS } from '@common/decorators/vendor-auth-errors.constants';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { RequireFeature } from '@modules/settings';
import { ActOnVendorVisitBookingUseCase } from '../../application/act-on-vendor-visit-booking.use-case';
import { GetVisitBookingUseCase } from '../../application/get-visit-booking.use-case';
import { ListVisitBookingsUseCase } from '../../application/list-visit-bookings.use-case';
import { CancelVendorVisitBookingDto } from '../dto/cancel-vendor-visit-booking.dto';
import { ListVendorVisitBookingsQueryDto } from '../dto/list-vendor-visit-bookings-query.dto';
import { VendorVisitBookingPageResponseDto } from '../dto/vendor-visit-booking-page-response.dto';
import { VendorVisitBookingResponseDto } from '../dto/vendor-visit-booking-response.dto';
import { toVendorVisitBookingResponse } from '../to-vendor-visit-booking-response';

const ACTION_ERRORS = [
  ErrorCode.FEATURE_DISABLED,
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.NOT_FOUND,
  ErrorCode.VISIT_ACTION_NOT_ALLOWED,
  ErrorCode.TRANSACTION_CONFLICT,
  ErrorCode.SERVICE_UNAVAILABLE,
  ...VENDOR_AUTH_ERRORS,
] as const;

/**
 * The store's visit bookings (VIS-API-1, visits.md §5.3), its own store from the token,
 * behind the `visits` flag but not `visitsEnabled`, so a store the admin turned off can
 * finish its bookings (D4). Only bookings that reached `booked` are shown. A repeated
 * action in the state it left answers the booking with no second effect.
 */
@ApiTags(API_TAGS.vendorVisits.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('visits')
@Controller('vendor/visits')
export class VisitBookingVendorController {
  constructor(
    private readonly listUseCase: ListVisitBookingsUseCase,
    private readonly getUseCase: GetVisitBookingUseCase,
    private readonly actUseCase: ActOnVendorVisitBookingUseCase,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'vendorListVisitBookings',
    summary: 'The store’s visit bookings',
    description:
      'Vendor dashboard, «الزيارات» → bookings: `startsAt` ascending, then id. `from`/`to` are visit days (`to − from` up to 31); `status` one or more of booked, checked_in, completed, cancelled, no_show.',
  })
  @ApiOkResponse({
    type: VendorVisitBookingPageResponseDto,
    description: 'One page of bookings.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...VENDOR_AUTH_ERRORS,
  )
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListVendorVisitBookingsQueryDto,
  ): Promise<VendorVisitBookingPageResponseDto> {
    const page = await this.listUseCase.execute(
      {
        vendorId: organisationOf(user),
        bookedOnly: true,
        ...(query.status === undefined ? {} : { statuses: query.status }),
        ...(query.from === undefined ? {} : { from: query.from }),
        ...(query.to === undefined ? {} : { to: query.to }),
      },
      toPageRequest(query),
    );
    return {
      items: page.items.map(toVendorVisitBookingResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'vendorGetVisitBooking',
    summary: 'A visit booking',
    description:
      'Vendor dashboard, booking detail, with the customer’s name and mobile and the store’s `allowedActions`. NOT_FOUND for another store’s booking.',
  })
  @ApiOkResponse({
    type: VendorVisitBookingResponseDto,
    description: 'The booking.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...VENDOR_AUTH_ERRORS,
  )
  async get(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<VendorVisitBookingResponseDto> {
    return toVendorVisitBookingResponse(
      await this.getUseCase.execute(organisationOf(user), params.id),
    );
  }

  @Post(':id/check-in')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'vendorCheckInVisitBooking',
    summary: 'Check the visitors in',
    description:
      'Vendor dashboard, «تسجيل الحضور»: from `booked`, on the visit day or the day after (Riyadh).',
  })
  @ApiOkResponse({
    type: VendorVisitBookingResponseDto,
    description: 'The booking.',
  })
  @ApiErrorResponses(...ACTION_ERRORS)
  async checkIn(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<VendorVisitBookingResponseDto> {
    return toVendorVisitBookingResponse(
      await this.actUseCase.execute(
        organisationOf(user),
        params.id,
        'check_in',
      ),
    );
  }

  @Post(':id/no-show')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'vendorMarkVisitNoShow',
    summary: 'Mark a no-show',
    description:
      'Vendor dashboard, «لم يحضر»: from `booked`, once the slot started. No refund.',
  })
  @ApiOkResponse({
    type: VendorVisitBookingResponseDto,
    description: 'The booking.',
  })
  @ApiErrorResponses(...ACTION_ERRORS)
  async noShow(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<VendorVisitBookingResponseDto> {
    return toVendorVisitBookingResponse(
      await this.actUseCase.execute(organisationOf(user), params.id, 'no_show'),
    );
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'vendorCancelVisitBooking',
    summary: 'Cancel a visit booking',
    description:
      'Vendor dashboard, «إلغاء الزيارة»: from `booked`, with a reason the customer sees. The paid fee goes back in full and the customer gets a push.',
  })
  @ApiOkResponse({
    type: VendorVisitBookingResponseDto,
    description: 'The booking.',
  })
  @ApiErrorResponses(...ACTION_ERRORS)
  async cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: CancelVendorVisitBookingDto,
  ): Promise<VendorVisitBookingResponseDto> {
    return toVendorVisitBookingResponse(
      await this.actUseCase.execute(
        organisationOf(user),
        params.id,
        'cancel',
        body.reason,
      ),
    );
  }
}
