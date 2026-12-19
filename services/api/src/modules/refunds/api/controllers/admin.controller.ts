import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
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
import { Money } from '@common/money/money';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { OrderResponseDto } from '@modules/orders';
import { RequireFeature } from '@modules/settings';
import { CancelOrderUseCase } from '../../application/cancel-order.use-case';
import { AdminCancelOrderDto } from '../dto/admin-cancel-order.dto';
import { toCancelledOrderResponse } from '../to-cancelled-order-response';

/** An admin cancelling an order with a full or partial refund (CAN-API-1), behind the `cancellation` flag. */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('cancellation')
@Controller('admin')
@RequirePermission('orders')
export class AdminRefundsController {
  constructor(private readonly cancel: CancelOrderUseCase) {}

  @Post('orders/:id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminOrders.name)
  @ApiOperation({
    operationId: 'adminCancelOrder',
    summary: 'Cancel an order with a refund',
    description:
      'Admin dashboard, order «إلغاء واسترداد»: at any stage before delivery, with a full or partial refund (`refundHalalas`, left out: all that can still be refunded). `refundTo: card` sends it back to the card that paid as far as it can take it, the rest to the wallet; `wallet` credits the wallet at once. Frees the day’s capacity before preparing. ORDER_TRANSITION_NOT_ALLOWED for an order already cancelled, delivered, collected or returned; REFUND_EXCEEDS_PAID above what can still be refunded (`details.refundableHalalas`). Audited. FEATURE_DISABLED while `features.cancellation` is off.',
  })
  @ApiOkResponse({ type: OrderResponseDto, description: 'The order after it.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.ORDER_TRANSITION_NOT_ALLOWED,
    ErrorCode.REFUND_EXCEEDS_PAID,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async cancelOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: AdminCancelOrderDto,
  ): Promise<OrderResponseDto> {
    const { order, refunds } = await this.cancel.execute({
      orderId: params.id,
      actor: { type: 'admin', id: user.userId },
      note: body.reason,
      refundTo: body.refundTo,
      amount:
        body.refundHalalas === undefined ? null : Money.of(body.refundHalalas),
      idempotencyKey: null,
    });
    return toCancelledOrderResponse(order, refunds, 'admin');
  }
}
