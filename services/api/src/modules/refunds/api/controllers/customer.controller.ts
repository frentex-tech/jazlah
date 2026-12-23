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
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { CUSTOMER_AUTH_ERRORS } from '@common/decorators/customer-auth-errors.constants';
import { IdempotencyKey } from '@common/decorators/idempotency-key.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { OrderDetailResponder, OrderResponseDto } from '@modules/orders';
import { RequireFeature } from '@modules/settings';
import { CancelOrderUseCase } from '../../application/cancel-order.use-case';
import { QuoteOrderCancellationUseCase } from '../../application/quote-order-cancellation.use-case';
import { CancelOrderDto } from '../dto/cancel-order.dto';
import { CancellationQuoteResponseDto } from '../dto/cancellation-quote-response.dto';
import { toCancellationQuoteResponse } from '../to-cancellation-quote-response';

/** A customer cancelling their order with a refund (CAN-API-1), behind the `cancellation` flag. */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('cancellation')
@Controller('customer')
export class CustomerRefundsController {
  constructor(
    private readonly quote: QuoteOrderCancellationUseCase,
    private readonly cancel: CancelOrderUseCase,
    private readonly detail: OrderDetailResponder,
  ) {}

  @Get('orders/:id/cancellation-quote')
  @ApiTags(API_TAGS.customerOrders.name)
  @ApiOperation({
    operationId: 'customerGetCancellationQuote',
    summary: 'What cancelling my order gives back',
    description:
      'Customer app, cancel sheet: the amounts and whether the refund can go back to the card, before the customer confirms. CANCEL_NOT_ALLOWED once the store has started preparing; ADHA_CANCEL_WINDOW_CLOSED for an Eid al-Adha order after its `adha.cancelUntil` (`details.cancelUntil`). FEATURE_DISABLED while `features.cancellation` is off.',
  })
  @ApiOkResponse({
    type: CancellationQuoteResponseDto,
    description: 'The quote.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.CANCEL_NOT_ALLOWED,
    ErrorCode.ADHA_CANCEL_WINDOW_CLOSED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async getCancellationQuote(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<CancellationQuoteResponseDto> {
    return toCancellationQuoteResponse(
      await this.quote.execute(user.userId, params.id),
    );
  }

  @Post('orders/:id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.customerOrders.name)
  @ApiOperation({
    operationId: 'customerCancelOrder',
    summary: 'Cancel my order',
    description:
      'Customer app, order screen «إلغاء الطلب»: free before the store starts preparing (status `pending_payment`, `new` or `confirmed`). Refunds what was paid (see GET …/cancellation-quote): with `refundTo: card`, back to the card that paid as far as it can take it and the rest (a wallet part, or everything for cash on delivery) to the wallet; with `wallet`, all to the wallet at once. A card refund shows `pending` in `refunds` until the provider confirms it. Frees the day’s capacity. CANCEL_NOT_ALLOWED after that: show the customer-service hint. An Eid al-Adha order also only until its `adha.cancelUntil` (the slot’s start minus the season’s `cancelUntilHoursBefore`): ADHA_CANCEL_WINDOW_CLOSED after it, nothing refunded. FEATURE_DISABLED while `features.cancellation` is off.',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'A UUID made once per attempt and sent again on a retry of it: the same key with the same body answers the first result and refunds once. A different body gives IDEMPOTENCY_KEY_REUSED. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.',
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
    ErrorCode.CANCEL_NOT_ALLOWED,
    ErrorCode.ADHA_CANCEL_WINDOW_CLOSED,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async cancelOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IdempotencyKey() idempotencyKey: string,
    @Body() body: CancelOrderDto,
  ): Promise<OrderResponseDto> {
    const { order } = await this.cancel.execute({
      orderId: params.id,
      actor: { type: 'customer', id: user.userId },
      note:
        body.note === undefined ? body.reason : `${body.reason}: ${body.note}`,
      refundTo: body.refundTo,
      amount: null,
      idempotencyKey,
    });
    return this.detail.customer(order);
  }
}
