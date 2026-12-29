import {
  Inject,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { IdempotencyKey } from '@common/decorators/idempotency-key.decorator';
import { CUSTOMER_AUTH_ERRORS } from '@common/decorators/customer-auth-errors.constants';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { AppError } from '@common/errors/app-error';
import { paymentsConfig } from '@config/payments.config';
import type { PaymentsConfig } from '@config/payments-config.type';
import { resolveLanguage } from '@common/i18n/resolve-language';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import {
  OrderDetailResponder,
  orderWindowOf,
  ReadOrderCancellationUseCase,
  RetryOrderPaymentUseCase,
  toOrderResponse,
} from '@modules/orders';
import { CheckoutPaymentResponseUseCase } from '../../application/checkout-payment-response.use-case';
import { ListCheckoutDaysUseCase } from '../../application/list-checkout-days.use-case';
import { ListPaymentMethodsUseCase } from '../../application/list-payment-methods.use-case';
import { PlaceOrderUseCase } from '../../application/place-order.use-case';
import { CheckoutDayListResponseDto } from '../dto/checkout-day-list-response.dto';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { ListCheckoutDaysQueryDto } from '../dto/list-checkout-days-query.dto';
import { ListPaymentMethodsQueryDto } from '../dto/list-payment-methods-query.dto';
import { OrderWithPaymentResponseDto } from '../dto/order-with-payment-response.dto';
import { PaymentMethodListResponseDto } from '../dto/payment-method-list-response.dto';
import { PlaceOrderDto } from '../dto/place-order.dto';
import { toCheckoutDayListResponse } from '../to-checkout-day-list-response';
import { toPaymentMethodListResponse } from '../to-payment-method-list-response';

/**
 * The days the cart can be fulfilled on (SCH-API-2: the route reads the cart, so it lives
 * here), the available payment methods, placing an order, and retrying online payment.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('customer')
export class CustomerCheckoutController {
  constructor(
    private readonly listCheckoutDaysUseCase: ListCheckoutDaysUseCase,
    private readonly listPaymentMethodsUseCase: ListPaymentMethodsUseCase,
    private readonly placeOrderUseCase: PlaceOrderUseCase,
    private readonly retryPayment: RetryOrderPaymentUseCase,
    @Inject(paymentsConfig.KEY) private readonly config: PaymentsConfig,
    private readonly paymentResponse: CheckoutPaymentResponseUseCase,
    private readonly cancellation: ReadOrderCancellationUseCase,
    @Inject(OrderDetailResponder)
    private readonly details: Pick<OrderDetailResponder, 'cookingOf'>,
  ) {}

  @Get('checkout/days')
  @ApiTags(API_TAGS.customerScheduling.name)
  @ApiOperation({
    operationId: 'customerListCheckoutDays',
    summary: 'Days I can choose',
    description:
      'Customer app, checkout day picker. Every day of the booking horizon from today (Riyadh), for the cart’s store and kinds of order: the cut-offs and lead days, closed days, the store’s capacity and, for pickup, its hours decide each day. Refetch after changing the method or the address. Unpaid orders past `expiresAt` no longer count against a day. An Eid al-Adha cart (#131) gets the season days only (no horizon, closed days or day capacity; `cutoffs.adha` and `lastBookingDate` apply), those whose methods include `method`, each with `label`, `hijriDay` and its `slots` for the store (full ones too); `reason` can then be `CUT_NOT_ALLOWED` or `COOKING_NOT_ALLOWED`; no season (or `features.adha` off): no day. CART_EMPTY for an empty cart; FULFILMENT_NOT_SUPPORTED when the cart’s products do not allow the method. ORDERING_PAUSED while orders are paused (`details.messageAr`, `details.messageEn`: the admin’s message).',
  })
  @ApiOkResponse({
    type: CheckoutDayListResponseDto,
    description: 'The days.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.CART_EMPTY,
    ErrorCode.FULFILMENT_NOT_SUPPORTED,
    ErrorCode.ORDERING_PAUSED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async listCheckoutDays(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListCheckoutDaysQueryDto,
  ): Promise<CheckoutDayListResponseDto> {
    return toCheckoutDayListResponse(
      await this.listCheckoutDaysUseCase.execute(
        user.userId,
        query.method,
        query.deliveryAddressId,
      ),
    );
  }

  @Get('checkout/payment-methods')
  @ApiTags(API_TAGS.customerCheckout.name)
  @ApiOperation({
    operationId: 'customerListPaymentMethods',
    summary: 'How I can pay',
    description:
      'Lists available methods for the cart, or for an unpaid order when orderId is supplied. Mada and card require a configured provider. Never `cod` for an Eid al-Adha cart (#131). While the wallet is on: its balance, and for the cart `wallet` (unavailable with INSUFFICIENT_BALANCE below the total); off: a balance of 0 and no `wallet`. An empty cart is not an error (#1060): the online methods, the wallet judged against 0, `totalHalalas: 0` and never `cod`, for paying a visit fee, an animal deposit or Sahm Al-Khair. NOT_FOUND for an unknown order and ORDER_NOT_PAYABLE for a closed order.',
  })
  @ApiOkResponse({
    type: PaymentMethodListResponseDto,
    description: 'The methods.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.ORDER_NOT_PAYABLE,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async listPaymentMethods(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListPaymentMethodsQueryDto,
  ): Promise<PaymentMethodListResponseDto> {
    return toPaymentMethodListResponse(
      await this.listPaymentMethodsUseCase.execute(user.userId, query.orderId),
    );
  }

  @Post('orders/:id/payments')
  @ApiTags(API_TAGS.customerCheckout.name)
  @ApiOperation({
    operationId: 'customerCreateOrderPayment',
    summary: 'Pay an unpaid order again',
    description:
      'Creates or resumes a mada or card attempt for a pending order. A different method while an attempt is open gives PAYMENT_IN_PROGRESS. After 10 minutes the provider is checked before a new attempt. Expired or closed orders give ORDER_NOT_PAYABLE.',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'Reuse this UUID with the same body to resume an attempt. A different body gives IDEMPOTENCY_KEY_REUSED. Missing or invalid UUID gives VALIDATION_FAILED.',
    schema: {
      type: 'string',
      format: 'uuid',
      example: '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90',
    },
  })
  @ApiCreatedResponse({
    type: OrderWithPaymentResponseDto,
    description: 'The order and the payment attempt.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.ORDER_NOT_PAYABLE,
    ErrorCode.OCCASION_ACTION_NOT_ALLOWED,
    ErrorCode.PAYMENT_IN_PROGRESS,
    ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE,
    ErrorCode.WALLET_INSUFFICIENT,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async createOrderPayment(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IdempotencyKey() idempotencyKey: string,
    @Headers('accept-language') language: string | undefined,
    @Body() body: CreatePaymentDto,
  ): Promise<OrderWithPaymentResponseDto> {
    const webLocale = this.webLocale(body);
    const { order, payment, knownStatus, deferSession } =
      await this.retryPayment.execute(
        user.userId,
        params.id,
        idempotencyKey,
        body,
      );
    // `canComplain` stays false: an order is not received when its payment is first retried
    // (a replay of the same key later answers the first result; GET has the live value).
    const { canCancel, adha } = await this.cancellation.execute(
      order,
      'customer',
    );
    return {
      order: {
        ...toOrderResponse(
          order,
          'customer',
          payment,
          null,
          // The same cookingJob as the next GET (contract kitchens.md §5.6).
          await this.details.cookingOf(order.id, 'customer'),
        ),
        canCancel,
        adha,
        window: orderWindowOf(order, adha),
      },
      payment: await this.paymentResponse.execute(
        order,
        resolveLanguage(language),
        payment,
        knownStatus,
        deferSession,
        webLocale,
      ),
    };
  }

  @Post('orders')
  @ApiTags(API_TAGS.customerCheckout.name)
  @ApiOperation({
    operationId: 'customerPlaceOrder',
    summary: 'Place my order',
    description:
      'Checks the cart and reserves the day. Cash on delivery follows the configured confirmation rule. Mada and card create a pending order and return a hosted payment action when available. Unpaid orders expire after 15 minutes, and a wallet part comes back when the online part fails or the order expires. `wallet` pays the whole total and confirms the order at once; `walletAmountHalalas` pays part beside another method. While the wallet is off, a wallet part is FEATURE_DISABLED (`details.feature` `wallet`) and `wallet` is PAYMENT_METHOD_NOT_AVAILABLE. Coupon discounts are included in the order total. An Eid al-Adha cart (#131) reserves its carcasses (the Adha quantities) in the cart’s slot instead of the day, after the same checks as PATCH /v1/customer/cart/fulfilment (ADHA_SLOT_REQUIRED, ADHA_CUT_NOT_ALLOWED, ADHA_COOKING_NOT_ALLOWED, DAY_NOT_AVAILABLE, DAY_FULL with `details.slotId` and `details.remaining`, also when another order took the last carcass); `cod` is never allowed for it (PAYMENT_METHOD_NOT_AVAILABLE).',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'Reuse this UUID with the same body to resume an attempt. A different body gives IDEMPOTENCY_KEY_REUSED. Missing or invalid UUID gives VALIDATION_FAILED.',
    schema: {
      type: 'string',
      format: 'uuid',
      example: '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90',
    },
  })
  @ApiCreatedResponse({
    type: OrderWithPaymentResponseDto,
    description: 'The order and its payment attempt.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.CART_EMPTY,
    ErrorCode.PRICE_CHANGED,
    ErrorCode.ITEM_UNAVAILABLE,
    ErrorCode.MIN_ORDER_NOT_MET,
    ErrorCode.COUPON_NOT_FOUND,
    ErrorCode.COUPON_EXPIRED,
    ErrorCode.COUPON_NOT_APPLICABLE,
    ErrorCode.COUPON_MIN_ORDER,
    ErrorCode.COUPON_LIMIT_REACHED,
    ErrorCode.FULFILMENT_REQUIRED,
    ErrorCode.FULFILMENT_NOT_SUPPORTED,
    ErrorCode.ADDRESS_NOT_COVERED,
    ErrorCode.DAY_FULL,
    ErrorCode.DAY_NOT_AVAILABLE,
    ErrorCode.ADHA_SLOT_REQUIRED,
    ErrorCode.ADHA_CUT_NOT_ALLOWED,
    ErrorCode.ADHA_COOKING_NOT_ALLOWED,
    ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE,
    ErrorCode.WALLET_INSUFFICIENT,
    ErrorCode.POINTS_REDEMPTION_OUT_OF_RANGE,
    ErrorCode.POINTS_INSUFFICIENT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.PROFILE_INCOMPLETE,
    ErrorCode.ORDERING_PAUSED,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.ACCOUNT_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async placeOrder(
    @CurrentUser() user: AuthenticatedUser,
    @IdempotencyKey() idempotencyKey: string,
    @Headers('accept-language') language: string | undefined,
    @Body() body: PlaceOrderDto,
  ): Promise<OrderWithPaymentResponseDto> {
    const webLocale = this.webLocale(body);
    const order = await this.placeOrderUseCase.execute(
      user.userId,
      idempotencyKey,
      body,
    );
    const payment = await this.paymentResponse.execute(
      order,
      resolveLanguage(language),
      undefined,
      undefined,
      false,
      webLocale,
    );
    // The same `canCancel` as the order's detail (QA R-M-2); `canComplain` stays false: a just-placed order is not received.
    const { canCancel, adha } = await this.cancellation.execute(
      order,
      'customer',
    );
    return {
      order: {
        ...toOrderResponse(
          order,
          'customer',
          payment,
          null,
          // The same cookingJob as the next GET (contract kitchens.md §5.6).
          await this.details.cookingOf(order.id, 'customer'),
        ),
        canCancel,
        adha,
        window: orderWindowOf(order, adha),
      },
      payment,
    };
  }

  private webLocale(body: CreatePaymentDto) {
    if (
      body.channel !== 'web' ||
      body.paymentMethod === 'cod' ||
      body.paymentMethod === 'wallet'
    )
      return undefined;
    if (!this.config.webBaseUrl)
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE);
    return body.locale ?? 'ar';
  }
}
