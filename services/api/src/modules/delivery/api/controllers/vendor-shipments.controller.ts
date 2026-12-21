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
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { AssignShipmentUseCase } from '../../application/assign-shipment.use-case';
import { ChangeShipmentStatusUseCase } from '../../application/change-shipment-status.use-case';
import { FindShipmentUseCase } from '../../application/find-shipment.use-case';
import { ListShipmentsUseCase } from '../../application/list-shipments.use-case';
import { AssignShipmentDto } from '../dto/assign-shipment.dto';
import { ChangeShipmentStatusDto } from '../dto/change-shipment-status.dto';
import { ListShipmentsQueryDto } from '../dto/list-shipments-query.dto';
import { ShipmentResponseDto } from '../dto/shipment-response.dto';
import { ShipmentPageResponseDto } from '../dto/shipment-page-response.dto';
import { toShipmentResponse } from '../to-shipment-response';
import { organisationOf } from '@common/auth/organisation-of';
import { VENDOR_AUTH_ERRORS } from '@common/decorators/vendor-auth-errors.constants';

@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.vendorDelivery.name)
@ApiErrorResponses(
  ...VENDOR_AUTH_ERRORS,
  ErrorCode.PERMISSION_DENIED,
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.NOT_FOUND,
  ErrorCode.CONFLICT,
  ErrorCode.ORDER_TRANSITION_NOT_ALLOWED,
  ErrorCode.ORDER_SHIPMENT_REQUIRED,
  ErrorCode.TRANSACTION_CONFLICT,
  ErrorCode.SERVICE_UNAVAILABLE,
)
@Controller('vendor/shipments')
export class VendorShipmentsController {
  constructor(
    private readonly listShipments: ListShipmentsUseCase,
    private readonly findShipment: FindShipmentUseCase,
    private readonly assignShipment: AssignShipmentUseCase,
    private readonly changeStatus: ChangeShipmentStatusUseCase,
  ) {}
  @Get()
  @ApiOperation({
    operationId: 'vendorListShipments',
    summary: 'List shipments',
    description:
      'Newest first; filtered by order, statuses and the order’s delivery day (Riyadh); vendor queries are always restricted to the signed-in vendor.',
  })
  @ApiOkResponse({
    description: 'The requested result.',
    type: ShipmentPageResponseDto,
  })
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListShipmentsQueryDto,
  ): Promise<ShipmentPageResponseDto> {
    const page = await this.listShipments.execute(
      {
        vendorId: organisationOf(user),
        orderId: query.orderId,
        statuses: query.status,
        from: query.from,
        to: query.to,
      },
      toPageRequest(query),
    );
    return {
      items: page.items.map(toShipmentResponse),
      nextCursor: toNextCursor(page),
    };
  }
  @Get(':id')
  @ApiOperation({
    operationId: 'vendorGetShipment',
    summary: 'Get shipment',
    description: 'NOT_FOUND for unknown or cross-vendor shipment IDs.',
  })
  @ApiOkResponse({
    description: 'The requested result.',
    type: ShipmentResponseDto,
  })
  async get(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<ShipmentResponseDto> {
    return toShipmentResponse(
      await this.findShipment.execute(params.id, organisationOf(user)),
    );
  }
  @Post(':id/assign')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'vendorAssignShipment',
    summary: 'Assign a courier',
    description:
      'Created or assigned shipments only. Duplicate assignment is idempotent.',
  })
  @ApiOkResponse({
    description: 'The requested result.',
    type: ShipmentResponseDto,
  })
  async assign(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: AssignShipmentDto,
  ): Promise<ShipmentResponseDto> {
    return toShipmentResponse(
      await this.assignShipment.execute(params.id, body, {
        type: 'vendor',
        id: user.userId,
        vendorId: organisationOf(user),
      }),
    );
  }
  @Post(':id/status')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'vendorChangeShipmentStatus',
    summary: 'Move shipment status',
    description:
      'Adjacent manual moves only; the order moves through its existing state machine in the same transaction. Duplicate status is idempotent. Only admins retry or return failed deliveries.',
  })
  @ApiOkResponse({
    description: 'The requested result.',
    type: ShipmentResponseDto,
  })
  async status(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: ChangeShipmentStatusDto,
  ): Promise<ShipmentResponseDto> {
    return toShipmentResponse(
      await this.changeStatus.execute(params.id, body.status, {
        type: 'vendor',
        id: user.userId,
        vendorId: organisationOf(user),
      }),
    );
  }
}
