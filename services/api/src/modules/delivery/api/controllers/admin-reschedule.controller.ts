import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RescheduleDeliveryUseCase } from '../../application/reschedule-delivery.use-case';
import { RescheduleDeliveryDto } from '../dto/reschedule-delivery.dto';
import { ShipmentResponseDto } from '../dto/shipment-response.dto';
import { toShipmentResponse } from '../to-shipment-response';
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.adminDelivery.name)
@ApiErrorResponses(
  ...ADMIN_AUTH_ERRORS,
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.NOT_FOUND,
  ErrorCode.CONFLICT,
  ErrorCode.ORDER_NOT_RESCHEDULABLE,
  ErrorCode.RESCHEDULE_SAME_DAY,
  ErrorCode.DAY_FULL,
  ErrorCode.DAY_NOT_AVAILABLE,
  ErrorCode.ADHA_SLOT_REQUIRED,
  ErrorCode.ADHA_CUT_NOT_ALLOWED,
  ErrorCode.ADHA_COOKING_NOT_ALLOWED,
  ErrorCode.FULFILMENT_NOT_SUPPORTED,
  ErrorCode.TRANSACTION_CONFLICT,
  ErrorCode.SERVICE_UNAVAILABLE,
)
@Controller('admin/orders')
// Delivery staff reschedule too (QA6, U-6).
@RequirePermission('orders', 'delivery')
export class AdminRescheduleController {
  constructor(private readonly reschedule: RescheduleDeliveryUseCase) {}
  @Post(':id/reschedule')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminRescheduleDelivery',
    summary: 'Reschedule an open delivery',
    description:
      'Ready or failed delivery only (ORDER_NOT_RESCHEDULABLE otherwise, with `details.status` and `details.fulfilment`; RESCHEDULE_SAME_DAY for the order’s current day): atomically moves capacity (an Eid al-Adha order: from its slot to `slotId`, required, a slot of a season day; DAY_NOT_AVAILABLE `NOT_SEASON_DAY` for another day, DAY_FULL `details.slotId`, `details.remaining` when full, RESCHEDULE_SAME_DAY for its own slot; the day must allow its lines as at checkout: ADHA_CUT_NOT_ALLOWED `{date, lineIds, allowedCutIds}`, ADHA_COOKING_NOT_ALLOWED `{date, lineIds}`), cancels the previous shipment, and creates its replacement. The order status is preserved. Provider work occurs after commit.',
  })
  @ApiOkResponse({
    description: 'The requested result.',
    type: ShipmentResponseDto,
  })
  async execute(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: RescheduleDeliveryDto,
  ): Promise<ShipmentResponseDto | null> {
    const shipment = await this.reschedule.execute(
      params.id,
      body.date,
      { type: 'admin', id: user.userId },
      body.slotId ?? null,
    );
    return shipment === null ? null : toShipmentResponse(shipment);
  }
}
