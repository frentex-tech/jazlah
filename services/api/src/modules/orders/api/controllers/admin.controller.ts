import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Ip,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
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
import { ExportOrdersUseCase } from '../../application/export-orders.use-case';
import { GetOrderBoardUseCase } from '../../application/get-order-board.use-case';
import { FindOrderCourierUseCase } from '../../application/find-order-courier.use-case';
import { toOrderResponse } from '../to-order-response';
import { toOrdersCsv } from '../to-orders-csv';
import { toOrderSummaryResponse } from '../to-order-summary-response';
import { ReadOrderCancellationUseCase } from '../../application/read-order-cancellation.use-case';
import { toOrderRefundResponse } from '../to-order-refund-response';
import { UpdateOrderInternalNoteUseCase } from '../../application/update-order-internal-note.use-case';
import { UpdateOrderInternalNoteDto } from '../dto/update-order-internal-note.dto';
import { ReadOrderTimelineUseCase } from '../../application/read-order-timeline.use-case';
import { toOrderTimelineResponse } from '../to-order-timeline-response';
import type { Order } from '../../domain/order.type';
import { ExportOrdersQueryDto } from '../dto/export-orders-query.dto';
import { OrderBoardQueryDto } from '../dto/order-board-query.dto';
import { OrderBoardResponseDto } from '../dto/order-board-response.dto';
import { OrderExportResponseDto } from '../dto/order-export-response.dto';

/**
 * Orders as admins see them, including the Sprint 3 order state transitions.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin')
@RequirePermission('orders')
export class AdminOrdersController {
  constructor(
    private readonly listOrders: ListAdminOrdersUseCase,
    private readonly findOrder: FindAdminOrderUseCase,
    private readonly readPayment: ReadOrderPaymentUseCase,
    private readonly findCourier: FindOrderCourierUseCase,
    private readonly board: GetOrderBoardUseCase,
    private readonly exporter: ExportOrdersUseCase,
    private readonly expirePage: ExpireOrderPageUseCase,
    private readonly expireOrder: ExpireOrderUseCase,
    private readonly moveOrder: TransitionOrderUseCase,
    private readonly cancellation: ReadOrderCancellationUseCase,
    private readonly internalNote: UpdateOrderInternalNoteUseCase,
    private readonly timeline: ReadOrderTimelineUseCase,
  ) {}

  @Get('orders')
  @ApiTags(API_TAGS.adminOrders.name)
  @ApiOperation({
    operationId: 'adminListOrders',
    summary: 'Orders',
    description:
      'Admin dashboard, orders list: every order, with a vendor filter and the refund-pending view (`refundPending=true`), newest first. Status is the value last committed by the order state machine. The payment timeout is deferred to a later payment task.',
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
        refundPending: query.refundPending === true,
      },
      toPageRequest(query),
    );
    return {
      items: (await this.expirePage.execute(page)).items.map((order) => ({
        ...toOrderSummaryResponse(order),
        refundPendingHalalas: order.refundPending.halalas,
      })),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('orders/board')
  @ApiTags(API_TAGS.adminOrders.name)
  @ApiOperation({
    operationId: 'adminGetOrderBoard',
    summary: 'The orders board',
    description:
      'Admin dashboard, /admin/orders/board: every order due on a fulfilment day (Riyadh), of every store or one, in a column per status (empty ones too), oldest first.',
  })
  @ApiOkResponse({ type: OrderBoardResponseDto, description: 'The board.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async getOrderBoard(
    @Query() query: OrderBoardQueryDto,
  ): Promise<OrderBoardResponseDto> {
    const board = await this.board.execute(query.date, query.vendorId);
    return {
      date: board.date,
      columns: board.columns.map((column) => ({
        status: column.status,
        orders: column.orders.map(toOrderSummaryResponse),
      })),
    };
  }

  @Get('orders/export')
  @ApiTags(API_TAGS.adminOrders.name)
  @ApiOperation({
    operationId: 'adminExportOrders',
    summary: 'Export orders as CSV',
    description:
      "Admin dashboard, orders «تصدير»: the orders placed in the Riyadh days (at most 31, both included), oldest first, as CSV text to save: UTF-8 with a BOM (Excel shows Arabic), a header row in `lang` (Arabic by default), CRLF line ends. Each row: number, Riyadh time, status, store, customer, phone, order type, fulfilment, its date, payment method, items, then SAR amounts with 2 decimals that reconcile: subtotal + delivery fee − coupon discount − points discount = total = paid from wallet (taken less given back) + paid by card or cash; VAT in the total; refunded (succeeded refunds). A cell starting with `=`, `+`, `-` or `@` is prefixed with `'` (not a negative amount).",
  })
  @ApiOkResponse({ type: OrderExportResponseDto, description: 'The file.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async exportOrders(
    @Query() query: ExportOrdersQueryDto,
  ): Promise<OrderExportResponseDto> {
    return {
      fileName: `jazlah-orders-${query.from}-${query.to}.csv`,
      content: toOrdersCsv(await this.exporter.execute(query), query.lang),
    };
  }

  @Get('orders/:id')
  @ApiTags(API_TAGS.adminOrders.name)
  @ApiOperation({
    operationId: 'adminGetOrder',
    summary: 'One order',
    description:
      'Admin dashboard, order detail, with `allowedTransitions` for this admin, `canCancel` (whether POST …/orders/{id}/cancel takes it now), the `internalNote` and the full `timeline`. Status is the value last committed by the state machine. NOT_FOUND for an unknown order.',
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
    return this.detail(await this.findOrder.execute(params.id));
  }

  /** The admin order detail, as GET answers it (QA H-4). */
  private async detail(found: Order): Promise<OrderResponseDto> {
    const { order, payment } = await this.readPayment.execute(found);
    const { canCancel, refunds, refundable } = await this.cancellation.execute(
      order,
      'admin',
    );
    const timeline = await this.timeline.execute(order, refunds);
    return {
      ...toOrderResponse(
        order,
        'admin',
        payment,
        await this.findCourier.execute(order.id),
      ),
      canCancel,
      timeline: timeline.map(toOrderTimelineResponse),
      refunds: refunds.map(toOrderRefundResponse),
      refundableHalalas: refundable.total.halalas,
      refundableCardHalalas: refundable.card.halalas,
    };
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

  @Patch('orders/:id/internal-note')
  @ApiTags(API_TAGS.adminOrders.name)
  @ApiOperation({
    operationId: 'adminUpdateOrderInternalNote',
    summary: 'Set the internal note of an order',
    description:
      'Admin dashboard, order detail «ملاحظة داخلية» (ADM-DSH-2): up to 1000 characters, an empty note clears it; seen only by admins (`internalNote`), never by the customer or the store. Audited with the note before and after; saving the same note again changes nothing and writes no audit entry. NOT_FOUND for an unknown order.',
  })
  @ApiOkResponse({
    type: OrderResponseDto,
    description: 'The order with its note.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async updateInternalNote(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: UpdateOrderInternalNoteDto,
    @Ip() ip: string | undefined,
  ): Promise<OrderResponseDto> {
    return this.detail(
      await this.internalNote.execute(params.id, body.note, {
        id: user.userId,
        ip: ip ?? null,
      }),
    );
  }
}
