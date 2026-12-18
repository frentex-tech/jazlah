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
import { toOrderResponse } from '../to-order-response';
import { toOrderSummaryResponse } from '../to-order-summary-response';
import { notImplemented } from '@common/errors/not-implemented';
import { CancelOrderDto } from '../dto/cancel-order.dto';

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
      ...toOrderResponse(order, 'customer', payment),
      freshness: await this.freshness.getForOrder(order.id),
    };
  }

  @Post('orders/:id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.customerOrders.name)
  @ApiOperation({
    operationId: 'customerCancelOrder',
    summary: 'Cancel my order',
    description:
      'Customer app, order screen «إلغاء الطلب»: free before the store starts preparing (status `pending_payment`, `new` or `confirmed`), refunded in full to the card or the wallet; frees the day’s capacity. CANCEL_NOT_ALLOWED after that: show the customer-service hint. FEATURE_DISABLED while `features.cancellation` is off. Until CAN-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({ type: OrderResponseDto, description: 'The order after it.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.CANCEL_NOT_ALLOWED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  cancelOrder(
    @Param() params: IdParamDto,
    @Body() body: CancelOrderDto,
  ): Promise<OrderResponseDto> {
    return notImplemented('CAN-API-1', params, body);
  }
}
