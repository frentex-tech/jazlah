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
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { ReadOrderPaymentUseCase } from '../../application/read-order-payment.use-case';
import { ExpireOrderPageUseCase } from '../../application/expire-order-page.use-case';
import { ExpireOrderUseCase } from '../../application/expire-order.use-case';
import { FindAdminOrderUseCase } from '../../application/find-admin-order.use-case';
import { ListAdminOrdersUseCase } from '../../application/list-admin-orders.use-case';
import { TransitionOrderUseCase } from '../../application/transition-order.use-case';
import { ListAdminOrdersQueryDto } from '../dto/list-admin-orders-query.dto';
import { OrderPageResponseDto } from '../dto/order-page-response.dto';
import { OrderResponseDto } from '../dto/order-response.dto';
import { TransitionOrderDto } from '../dto/transition-order.dto';
import { toOrderResponse } from '../to-order-response';
import { toOrderSummaryResponse } from '../to-order-summary-response';
import { notImplemented } from '@common/errors/not-implemented';
import { AdminCancelOrderDto } from '../dto/admin-cancel-order.dto';
import { ExportOrdersQueryDto } from '../dto/export-orders-query.dto';
import { OrderBoardQueryDto } from '../dto/order-board-query.dto';
import { OrderBoardResponseDto } from '../dto/order-board-response.dto';
import { OrderExportResponseDto } from '../dto/order-export-response.dto';

/**
 * Orders as admins see them, including the Sprint 3 order state transitions.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin')
export class AdminOrdersController {
  constructor(
    private readonly listOrders: ListAdminOrdersUseCase,
    private readonly findOrder: FindAdminOrderUseCase,
    private readonly readPayment: ReadOrderPaymentUseCase,
    private readonly expirePage: ExpireOrderPageUseCase,
    private readonly expireOrder: ExpireOrderUseCase,
    private readonly moveOrder: TransitionOrderUseCase,
  ) {}

  @Get('orders')
  @ApiTags(API_TAGS.adminOrders.name)
  @ApiOperation({
    operationId: 'adminListOrders',
    summary: 'Orders',
    description:
      'Admin dashboard, orders list: every order, with a vendor filter, newest first. Status is the value last committed by the order state machine. The payment timeout is deferred to a later payment task.',
  })
  @ApiOkResponse({
    type: OrderPageResponseDto,
    description: 'One page of orders.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async list(
    @Query() query: ListAdminOrdersQueryDto,
  ): Promise<OrderPageResponseDto> {
    const page = await this.listOrders.execute(
      {
        vendorId: query.vendorId,
        status: query.status,
        paymentMethod: query.paymentMethod,
        fulfilmentDate: query.fulfilmentDate,
        search: query.q,
      },
      toPageRequest(query),
    );
    return {
      items: (await this.expirePage.execute(page)).items.map(
        toOrderSummaryResponse,
      ),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('orders/board')
  @ApiTags(API_TAGS.adminOrders.name)
  @ApiOperation({
    operationId: 'adminGetOrderBoard',
    summary: 'The orders board',
    description:
      'Admin dashboard, /admin/orders/board: one day’s orders in status columns. Until ADM-DSH-2 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({ type: OrderBoardResponseDto, description: 'The board.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  getOrderBoard(
    @Query() query: OrderBoardQueryDto,
  ): Promise<OrderBoardResponseDto> {
    return notImplemented('ADM-DSH-2', query);
  }

  @Get('orders/export')
  @ApiTags(API_TAGS.adminOrders.name)
  @ApiOperation({
    operationId: 'adminExportOrders',
    summary: 'Export orders as CSV',
    description:
      'Admin dashboard, orders «تصدير»: the orders placed in the days, as CSV text to save. Until ADM-DSH-2 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({ type: OrderExportResponseDto, description: 'The file.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  exportOrders(
    @Query() query: ExportOrdersQueryDto,
  ): Promise<OrderExportResponseDto> {
    return notImplemented('ADM-DSH-2', query);
  }

  @Get('orders/:id')
  @ApiTags(API_TAGS.adminOrders.name)
  @ApiOperation({
    operationId: 'adminGetOrder',
    summary: 'One order',
    description:
      'Admin dashboard, order detail, with `allowedTransitions` for this admin. Status is the value last committed by the state machine. NOT_FOUND for an unknown order.',
  })
  @ApiOkResponse({
    type: OrderResponseDto,
    description: 'The order.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async getOrder(@Param() params: IdParamDto): Promise<OrderResponseDto> {
    const { order, payment } = await this.readPayment.execute(
      await this.findOrder.execute(params.id),
    );
    return toOrderResponse(order, 'admin', payment);
  }

  @Post('orders/:id/transition')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminOrders.name)
  @ApiOperation({
    operationId: 'adminTransitionOrder',
    summary: 'Move an order to another status',
    description:
      'Admin dashboard, order actions. Moves the order along its state machine: `to` must be one of the order’s `allowedTransitions`, else ORDER_TRANSITION_NOT_ALLOWED (`details.from`, `details.to`). The move and one history row are saved together and published as `order.status.changed` after commit. Rejecting a COD order under review is `{ to: "cancelled", note: <reason> }`. Admins alone can retry a failed delivery or return it. NOT_FOUND for an unknown order.',
  })
  @ApiOkResponse({
    type: OrderResponseDto,
    description: 'The order after the move.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.ORDER_TRANSITION_NOT_ALLOWED,
    ErrorCode.SLAUGHTER_TIME_REQUIRED,
    ErrorCode.SLAUGHTER_TIME_INVALID,
    ErrorCode.ORDER_SHIPMENT_REQUIRED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async transitionOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: TransitionOrderDto,
  ): Promise<OrderResponseDto> {
    await this.expireOrder.execute(params.id);
    const order = await this.moveOrder.execute(
      params.id,
      body.to,
      { type: 'admin', id: user.userId },
      body.note ?? null,
      body.slaughteredAt === undefined
        ? undefined
        : new Date(body.slaughteredAt),
    );
    return toOrderResponse(order, 'admin');
  }

  @Post('orders/:id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminOrders.name)
  @ApiOperation({
    operationId: 'adminCancelOrder',
    summary: 'Cancel an order with a refund',
    description:
      'Admin dashboard, order «إلغاء واسترداد»: at any stage before delivery, with a full or partial refund to the card or the wallet; frees the day’s capacity before preparing. ORDER_TRANSITION_NOT_ALLOWED for an order already cancelled, delivered or collected; REFUND_EXCEEDS_PAID above what was paid. Audited. Until CAN-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({ type: OrderResponseDto, description: 'The order after it.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.ORDER_TRANSITION_NOT_ALLOWED,
    ErrorCode.REFUND_EXCEEDS_PAID,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  cancelOrder(
    @Param() params: IdParamDto,
    @Body() body: AdminCancelOrderDto,
  ): Promise<OrderResponseDto> {
    return notImplemented('CAN-API-1', params, body);
  }
}
