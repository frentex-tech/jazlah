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
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { AcceptVendorOrderUseCase } from '../../application/accept-vendor-order.use-case';
import { StartPreparingOrderUseCase } from '../../application/start-preparing-order.use-case';
import { MarkOrderReadyUseCase } from '../../application/mark-order-ready.use-case';
import { MarkOrderCollectedUseCase } from '../../application/mark-order-collected.use-case';
import { RequestOrderCourierUseCase } from '../../application/request-order-courier.use-case';
import { StartPreparingOrderDto } from '../dto/start-preparing-order.dto';
import { OrderResponseDto } from '../dto/order-response.dto';
import { OrderDetailResponder } from '../order-detail-responder';
import { organisationOf } from '@common/auth/organisation-of';
import { VENDOR_AUTH_ERRORS } from '@common/decorators/vendor-auth-errors.constants';

@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.vendorOrders.name)
@ApiErrorResponses(
  ...VENDOR_AUTH_ERRORS,
  ErrorCode.PERMISSION_DENIED,
  ErrorCode.NOT_FOUND,
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.ORDER_TRANSITION_NOT_ALLOWED,
  ErrorCode.OCCASION_BALANCE_UNPAID,
  ErrorCode.ORDER_SHIPMENT_REQUIRED,
  ErrorCode.SLAUGHTER_TIME_REQUIRED,
  ErrorCode.SLAUGHTER_TIME_INVALID,
  ErrorCode.TRANSACTION_CONFLICT,
  ErrorCode.SERVICE_UNAVAILABLE,
)
@Controller('vendor/orders')
export class VendorOrderActionsController {
  constructor(
    private readonly acceptOrder: AcceptVendorOrderUseCase,
    private readonly startOrder: StartPreparingOrderUseCase,
    private readonly readyOrder: MarkOrderReadyUseCase,
    private readonly collectOrder: MarkOrderCollectedUseCase,
    private readonly courier: RequestOrderCourierUseCase,
    private readonly detail: OrderDetailResponder,
  ) {}

  @Post(':id/accept')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'vendorAcceptOrder',
    summary: 'Accept a COD order',
    description:
      'Only a COD order in new can be accepted; concurrent duplicate acceptance is rejected. Own vendor only; NOT_FOUND for another vendor.',
  })
  @ApiOkResponse({
    type: OrderResponseDto,
    description: 'The order after this action.',
  })
  async acceptOrderAction(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<OrderResponseDto> {
    const order = await this.acceptOrder.execute(params.id, {
      type: 'vendor',
      id: user.userId,
      vendorId: organisationOf(user),
    });
    return this.detail.vendor(order);
  }

  @Post(':id/start-preparing')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'vendorStartPreparingOrder',
    summary: 'Start preparation',
    description:
      'Requires confirmed status; slaughteredAt is required when carcasses are present and must not be in the future. An occasion order not yet covered (wallet + captured payments + cash part < total) answers 409 OCCASION_BALANCE_UNPAID (`details.orderId`). Own vendor only; NOT_FOUND for another vendor.',
  })
  @ApiOkResponse({
    type: OrderResponseDto,
    description: 'The order after this action.',
  })
  async startOrderAction(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: StartPreparingOrderDto,
  ): Promise<OrderResponseDto> {
    const order = await this.startOrder.execute(
      params.id,
      { type: 'vendor', id: user.userId, vendorId: organisationOf(user) },
      body.slaughteredAt === undefined
        ? undefined
        : new Date(body.slaughteredAt),
    );
    return this.detail.vendor(order);
  }

  @Post(':id/mark-ready')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'vendorMarkOrderReady',
    summary: 'Mark prepared order ready',
    description:
      'Only preparing orders. The existing transition path creates the delivery shipment atomically. Own vendor only; NOT_FOUND for another vendor.',
  })
  @ApiOkResponse({
    type: OrderResponseDto,
    description: 'The order after this action.',
  })
  async readyOrderAction(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<OrderResponseDto> {
    const order = await this.readyOrder.execute(params.id, {
      type: 'vendor',
      id: user.userId,
      vendorId: organisationOf(user),
    });
    return this.detail.vendor(order);
  }

  @Post(':id/mark-collected')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'vendorMarkOrderCollected',
    summary: 'Confirm pickup collection',
    description:
      'Only ready pickup orders. Delivery orders cannot be collected. Own vendor only; NOT_FOUND for another vendor.',
  })
  @ApiOkResponse({
    type: OrderResponseDto,
    description: 'The order after this action.',
  })
  async collectOrderAction(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<OrderResponseDto> {
    const order = await this.collectOrder.execute(params.id, {
      type: 'vendor',
      id: user.userId,
      vendorId: organisationOf(user),
    });
    return this.detail.vendor(order);
  }

  @Post(':id/request-courier')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'vendorRequestOrderCourier',
    summary: 'Request courier assistance',
    description:
      'Only ready delivery orders. Records the operations request and alerts the admin room using existing realtime; no status change or duplicate shipment. Own vendor only; NOT_FOUND for another vendor.',
  })
  @ApiOkResponse({
    type: OrderResponseDto,
    description: 'The order after this action.',
  })
  async courierAction(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<OrderResponseDto> {
    const order = await this.courier.execute(params.id, {
      type: 'vendor',
      id: user.userId,
      vendorId: organisationOf(user),
    });
    return this.detail.vendor(order);
  }
}
