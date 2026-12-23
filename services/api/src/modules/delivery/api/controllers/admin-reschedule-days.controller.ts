import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { ListRescheduleDaysUseCase } from '@modules/orders';
import { RescheduleDayListResponseDto } from '../dto/reschedule-day-list-response.dto';

@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.adminDelivery.name)
@ApiErrorResponses(
  ...ADMIN_AUTH_ERRORS,
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.NOT_FOUND,
  ErrorCode.ORDER_NOT_RESCHEDULABLE,
  ErrorCode.SERVICE_UNAVAILABLE,
)
@Controller('admin/orders')
// The days only, not the order (its money and internal note): delivery staff pick a day too (QA6, U-6).
@RequirePermission('orders', 'delivery')
export class AdminRescheduleDaysController {
  constructor(private readonly days: ListRescheduleDaysUseCase) {}
  @Get(':id/reschedule-days')
  @ApiOperation({
    operationId: 'adminListRescheduleDays',
    summary: 'Days an open delivery can move to',
    description:
      'The days `adminRescheduleDelivery` accepts, by the same rules (the store’s capacity, cut-offs, closed days, the booking horizon), without the order’s current day; an unavailable day says why. An Eid al-Adha order (#131): the season days, its own day kept (another slot of it is a move), each with its `slots` for the store. Ready or failed delivery only (ORDER_NOT_RESCHEDULABLE otherwise). Needs `orders` or `delivery`.',
  })
  @ApiOkResponse({
    description: 'The days, in date order.',
    type: RescheduleDayListResponseDto,
  })
  async list(
    @Param() params: IdParamDto,
  ): Promise<RescheduleDayListResponseDto> {
    const days = await this.days.execute(params.id);
    return {
      items: days.map((day) => ({
        ...day,
        slots:
          day.slots === null ? null : day.slots.map((slot) => ({ ...slot })),
      })),
    };
  }
}
