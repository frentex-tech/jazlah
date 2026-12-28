import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { Controller, Get, Param, Query } from '@nestjs/common';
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
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { RequireFeature } from '@modules/settings';
import { GetVisitBookingUseCase } from '../../application/get-visit-booking.use-case';
import { ListVisitBookingsUseCase } from '../../application/list-visit-bookings.use-case';
import { AdminVisitBookingPageResponseDto } from '../dto/admin-visit-booking-page-response.dto';
import { AdminVisitBookingResponseDto } from '../dto/admin-visit-booking-response.dto';
import { ListAdminVisitBookingsQueryDto } from '../dto/list-admin-visit-bookings-query.dto';
import { toAdminVisitBookingResponse } from '../to-admin-visit-booking-response';

/**
 * Every visit booking for admins (VIS-API-1, visits.md §5.4): read only, under the
 * `orders` staff area and the `visits` flag.
 */
@ApiTags(API_TAGS.adminVisits.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('visits')
@RequirePermission('orders')
@Controller('admin/visits')
export class VisitBookingAdminController {
  constructor(
    private readonly listUseCase: ListVisitBookingsUseCase,
    private readonly getUseCase: GetVisitBookingUseCase,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'adminListVisitBookings',
    summary: 'Visit bookings',
    description:
      'Admin dashboard, «الزيارات» → bookings: every status, `startsAt` ascending. Filters: a vendor, statuses (comma list) and visit days (`to − from` up to 31).',
  })
  @ApiOkResponse({
    type: AdminVisitBookingPageResponseDto,
    description: 'One page of bookings.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async list(
    @Query() query: ListAdminVisitBookingsQueryDto,
  ): Promise<AdminVisitBookingPageResponseDto> {
    const page = await this.listUseCase.execute(
      {
        bookedOnly: false,
        ...(query.vendorId === undefined ? {} : { vendorId: query.vendorId }),
        ...(query.status === undefined ? {} : { statuses: query.status }),
        ...(query.from === undefined ? {} : { from: query.from }),
        ...(query.to === undefined ? {} : { to: query.to }),
      },
      toPageRequest(query),
    );
    return {
      items: page.items.map(toAdminVisitBookingResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'adminGetVisitBooking',
    summary: 'A visit booking',
    description:
      'Admin dashboard, booking detail: the vendor view plus the vendor and the payment. No actions in this part.',
  })
  @ApiOkResponse({
    type: AdminVisitBookingResponseDto,
    description: 'The booking.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async get(
    @Param() params: IdParamDto,
  ): Promise<AdminVisitBookingResponseDto> {
    return toAdminVisitBookingResponse(
      await this.getUseCase.execute(null, params.id),
    );
  }
}
