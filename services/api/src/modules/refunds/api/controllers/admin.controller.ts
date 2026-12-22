import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { IdempotencyKey } from '@common/decorators/idempotency-key.decorator';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { OrderResponseDto } from '@modules/orders';
import { RequireFeature } from '@modules/settings';
import { CancelOrderUseCase } from '../../application/cancel-order.use-case';
import { ListStuckCardRefundsUseCase } from '../../application/list-stuck-card-refunds.use-case';
import { RefundReturnedOrderUseCase } from '../../application/refund-returned-order.use-case';
import { SendCardRefundToWalletUseCase } from '../../application/send-card-refund-to-wallet.use-case';
import { SendCardRefundsUseCase } from '../../application/send-card-refunds.use-case';
import { AdminCancelOrderDto } from '../dto/admin-cancel-order.dto';
import { AdminRefundReturnedOrderDto } from '../dto/admin-refund-returned-order.dto';
import { CardRefundToWalletResponseDto } from '../dto/card-refund-to-wallet-response.dto';
import {
  RetryPendingRefundsResponseDto,
  StuckRefundResponseDto,
} from '../dto/stuck-refund-response.dto';
import { toCancelledOrderResponse } from '../to-cancelled-order-response';

/**
 * An admin cancelling an order with a full or partial refund (CAN-API-1), behind the
 * `cancellation` flag; and sending a card refund the provider will not make to the wallet
 * instead, and refunding a returned order, whatever the flag (card refunds also come from
 * complaints and returns).
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin')
@RequirePermission('orders')
export class AdminRefundsController {
  constructor(
    private readonly cancel: CancelOrderUseCase,
    private readonly toWallet: SendCardRefundToWalletUseCase,
    private readonly refundReturned: RefundReturnedOrderUseCase,
    private readonly listStuck: ListStuckCardRefundsUseCase,
    private readonly sendPending: SendCardRefundsUseCase,
  ) {}

  @Get('refunds/stuck')
  @ApiTags(API_TAGS.adminOrders.name)
  @ApiOperation({
    operationId: 'adminListStuckRefunds',
    summary: 'List failed or overdue (>24h) card refunds',
    description:
      'Admin dashboard, stuck refunds queue: card refunds that failed permanently or have been pending for more than 24 hours, oldest first.',
  })
  @ApiOkResponse({
    type: StuckRefundResponseDto,
    isArray: true,
    description: 'Stuck card refunds.',
  })
  @ApiErrorResponses(ErrorCode.SERVICE_UNAVAILABLE, ...ADMIN_AUTH_ERRORS)
  async listStuckRefunds(): Promise<StuckRefundResponseDto[]> {
    const rows = await this.listStuck.execute();
    return rows.map((row) => ({
      id: row.id,
      orderId: row.orderId,
      userId: row.userId,
      amountHalalas: row.amount.halalas,
      status: row.status === 'failed' ? 'failed' : 'pending',
      overdue: row.overdue,
      reason: row.reason,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  @Post('refunds/retry-pending')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminOrders.name)
  @ApiOperation({
    operationId: 'adminRetryPendingCardRefunds',
    summary: 'Retry pending card refunds now',
    description:
      'Admin dashboard, stuck refunds queue: runs one pass of the card-refunds sender immediately.',
  })
  @ApiOkResponse({
    type: RetryPendingRefundsResponseDto,
    description: 'How many pending card refunds were processed.',
  })
  @ApiErrorResponses(ErrorCode.SERVICE_UNAVAILABLE, ...ADMIN_AUTH_ERRORS)
  async retryPendingCardRefunds(): Promise<RetryPendingRefundsResponseDto> {
    return { processed: await this.sendPending.execute(50) };
  }

  @Post('orders/:id/cancel')
  @RequireFeature('cancellation')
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

  @Post('refunds/:id/to-wallet')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminOrders.name)
  @ApiOperation({
    operationId: 'adminSendCardRefundToWallet',
    summary: 'Send a stuck card refund to the wallet instead',
    description:
      'Admin dashboard, order refunds «حوّل للمحفظة»: for a card refund that `failed`, or is still pending and `overdue` (a day after it was made). The card refund becomes `failed` and the same amount is credited to the customer’s wallet as a new refund. Once per card refund: a repeat answers the first result. NOT_FOUND for an unknown refund; REFUND_NOT_REDIRECTABLE for any other refund (`details.status`). Audited.',
  })
  @ApiOkResponse({
    type: CardRefundToWalletResponseDto,
    description: 'The refund to the wallet.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.REFUND_NOT_REDIRECTABLE,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async sendCardRefundToWallet(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<CardRefundToWalletResponseDto> {
    const result = await this.toWallet.execute(params.id, user.userId);
    return { refundId: result.refundId, amountHalalas: result.amountHalalas };
  }

  @Post('orders/:id/refund')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminOrders.name)
  @ApiOperation({
    operationId: 'adminRefundReturnedOrder',
    summary: 'Refund a returned order, or the rest of a cancelled one',
    description:
      'Admin dashboard, order «استرداد»: a returned order (after a failed delivery was returned, the money still held is its captured card payment; the wallet part came back with the return), or a cancelled order while `refundableHalalas` > 0 (a partial «إلغاء واسترداد» kept the rest). A full or partial refund (`refundHalalas`, left out: all of `refundableHalalas`): `refundTo: card` back to the card that paid as far as it takes it (one card refund per payment), the rest to the wallet; `wallet` credits the wallet at once. ORDER_NOT_RETURNED for any other status, and for a cancelled order with nothing left (`details.status`): cancel with a refund or resolve a complaint instead; REFUND_EXCEEDS_PAID above what can still be refunded (`details.refundableHalalas`), also when two arrive at once. Audited and recorded in finance like every refund.',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'A UUID the dashboard makes once per attempt and sends again on a retry of the same attempt: the same key and body answer the first success again, the same key with another body is IDEMPOTENCY_KEY_REUSED; a refusal is not kept. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.',
    schema: {
      type: 'string',
      format: 'uuid',
      example: '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90',
    },
  })
  @ApiOkResponse({ type: OrderResponseDto, description: 'The order after it.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.ORDER_NOT_RETURNED,
    ErrorCode.REFUND_EXCEEDS_PAID,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async refundReturnedOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IdempotencyKey() idempotencyKey: string,
    @Body() body: AdminRefundReturnedOrderDto,
  ): Promise<OrderResponseDto> {
    const { order, refunds } = await this.refundReturned.execute({
      orderId: params.id,
      actorId: user.userId,
      reason: body.reason,
      refundTo: body.refundTo,
      amount:
        body.refundHalalas === undefined ? null : Money.of(body.refundHalalas),
      idempotencyKey,
    });
    return toCancelledOrderResponse(order, refunds, 'admin');
  }
}
