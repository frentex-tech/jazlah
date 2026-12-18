import {
  Body,
  Controller,
  forwardRef,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { FreshnessService } from '@modules/freshness';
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
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { ReadOrderPaymentUseCase } from '../../application/read-order-payment.use-case';
import { ExpireOrderPageUseCase } from '../../application/expire-order-page.use-case';
import { FindCustomerOrderUseCase } from '../../application/find-customer-order.use-case';
import { ListCustomerOrdersUseCase } from '../../application/list-customer-orders.use-case';
import { ListCustomerOrdersQueryDto } from '../dto/list-customer-orders-query.dto';
import { OrderPageResponseDto } from '../dto/order-page-response.dto';
import { OrderResponseDto } from '../dto/order-response.dto';
import { FindOrderCourierUseCase } from '../../application/find-order-courier.use-case';
import { toOrderResponse } from '../to-order-response';
import { toOrderSummaryResponse } from '../to-order-summary-response';
import { notImplemented } from '@common/errors/not-implemented';
import { CancelOrderDto } from '../dto/cancel-order.dto';
import { CancellationQuoteResponseDto } from '../dto/cancellation-quote-response.dto';
import { IdempotencyKey } from '@common/decorators/idempotency-key.decorator';

/**
 * The customer’s orders (ORD-API-3): the list and the detail, read from what was saved when each was placed.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('customer')
export class CustomerOrdersController {
  constructor(
    private readonly listOrders: ListCustomerOrdersUseCase,
    private readonly findOrder: FindCustomerOrderUseCase,
    private readonly readPayment: ReadOrderPaymentUseCase,
    private readonly findCourier: FindOrderCourierUseCase,
    private readonly expirePage: ExpireOrderPageUseCase,
    @Inject(forwardRef(() => FreshnessService))
    private readonly freshness: FreshnessService,
  ) {}

  @Get('orders')
  @ApiTags(API_TAGS.customerOrders.name)
  @ApiOperation({
    operationId: 'customerListOrders',
    summary: 'My orders',
    description:
      'Customer app, orders tab: newest first, `current` or `past`. Status is the value last committed by the order state machine; customers cannot move statuses in Sprint 3.',
  })
  @ApiOkResponse({
    type: OrderPageResponseDto,
    description: 'One page of orders.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListCustomerOrdersQueryDto,
  ): Promise<OrderPageResponseDto> {
    const page = await this.listOrders.execute(
      user.userId,
      query.scope,
      toPageRequest(query),
    );
    return {
      items: (await this.expirePage.execute(page)).items.map(
        toOrderSummaryResponse,
      ),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('orders/:id')
  @ApiTags(API_TAGS.customerOrders.name)
  @ApiOperation({
    operationId: 'customerGetOrder',
    summary: 'One of my orders',
    description:
      'Customer order detail and payment result. Pending payments are checked with the provider. Unpaid orders expire after 15 minutes. NOT_FOUND for an unknown order.',
  })
  @ApiOkResponse({
    type: OrderResponseDto,
    description: 'The order.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async getOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<OrderResponseDto> {
    const { order, payment } = await this.readPayment.execute(
      await this.findOrder.execute(user.userId, params.id),
    );
    return {
      ...toOrderResponse(
        order,
        'customer',
        payment,
        await this.findCourier.execute(order.id),
      ),
      freshness: await this.freshness.getForOrder(order.id),
    };
  }

  @Get('orders/:id/cancellation-quote')
  @ApiTags(API_TAGS.customerOrders.name)
  @ApiOperation({
    operationId: 'customerGetCancellationQuote',
    summary: 'What cancelling my order gives back',
    description:
      'Customer app, cancel sheet: the amounts and whether the refund can go back to the card, before the customer confirms. CANCEL_NOT_ALLOWED once the store has started preparing. FEATURE_DISABLED while `features.cancellation` is off. Until CAN-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: CancellationQuoteResponseDto,
    description: 'The quote.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.CANCEL_NOT_ALLOWED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  getCancellationQuote(
    @Param() params: IdParamDto,
  ): Promise<CancellationQuoteResponseDto> {
    return notImplemented('CAN-API-1', params);
  }

  @Post('orders/:id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.customerOrders.name)
  @ApiOperation({
    operationId: 'customerCancelOrder',
    summary: 'Cancel my order',
    description:
      'Customer app, order screen «إلغاء الطلب»: free before the store starts preparing (status `pending_payment`, `new` or `confirmed`), refunded (what was paid minus the cancellation fee, 0 by default; see GET …/cancellation-quote) to the card or the wallet; frees the day’s capacity. CANCEL_NOT_ALLOWED after that: show the customer-service hint. FEATURE_DISABLED while `features.cancellation` is off. Until CAN-API-1 lands: NOT_IMPLEMENTED.',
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
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  cancelOrder(
    @Param() params: IdParamDto,
    @IdempotencyKey() idempotencyKey: string,
    @Body() body: CancelOrderDto,
  ): Promise<OrderResponseDto> {
    return notImplemented('CAN-API-1', params, idempotencyKey, body);
  }
}
