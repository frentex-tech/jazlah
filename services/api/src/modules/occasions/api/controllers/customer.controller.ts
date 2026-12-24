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
import { CUSTOMER_AUTH_ERRORS } from '@common/decorators/customer-auth-errors.constants';
import { IdempotencyKey } from '@common/decorators/idempotency-key.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { toPublicProductResponse } from '@modules/catalog';
import { RequireFeature } from '@modules/settings';
import { AcceptOccasionQuoteUseCase } from '../../application/accept-occasion-quote.use-case';
import { CancelMyOccasionUseCase } from '../../application/cancel-my-occasion.use-case';
import { ChooseOccasionCodBalanceUseCase } from '../../application/choose-occasion-cod-balance.use-case';
import { PayOccasionUseCase } from '../../application/pay-occasion.use-case';
import { CreateOccasionRequestUseCase } from '../../application/create-occasion-request.use-case';
import { EstimateOccasionUseCase } from '../../application/estimate-occasion.use-case';
import { GetMyOccasionUseCase } from '../../application/get-my-occasion.use-case';
import { GetOccasionAvailabilityUseCase } from '../../application/get-occasion-availability.use-case';
import { ListMyOccasionsUseCase } from '../../application/list-my-occasions.use-case';
import { ListOccasionProductsUseCase } from '../../application/list-occasion-products.use-case';
import type { OccasionDraftCommand } from '../../application/occasion-draft-command.type';
import type { OccasionDraftLineCommand } from '../../application/occasion-draft-line-command.type';
import type { OccasionEstimateCommand } from '../../application/occasion-estimate-command.type';
import { RequestOccasionChangeUseCase } from '../../application/request-occasion-change.use-case';
import { CancelOccasionRequestDto } from '../dto/cancel-occasion-request.dto';
import { CreateOccasionRequestDto } from '../dto/create-occasion-request.dto';
import type { OccasionLineInputDto } from '../dto/occasion-line-input.dto';
import { EstimateOccasionDto } from '../dto/estimate-occasion.dto';
import { OccasionAvailabilityQueryDto } from '../dto/occasion-availability-query.dto';
import { OccasionAvailabilityResponseDto } from '../dto/occasion-availability-response.dto';
import { OccasionEstimateResponseDto } from '../dto/occasion-estimate-response.dto';
import { OccasionPageResponseDto } from '../dto/occasion-page-response.dto';
import { OccasionWithPaymentResponseDto } from '../dto/occasion-with-payment-response.dto';
import { PayOccasionDto } from '../dto/pay-occasion.dto';
import { OccasionProductsResponseDto } from '../dto/occasion-products-response.dto';
import { OccasionResponseDto } from '../dto/occasion-response.dto';
import { RequestOccasionChangeDto } from '../dto/request-occasion-change.dto';
import { toOccasionAvailabilityResponse } from '../to-occasion-availability-response';
import { toOccasionEstimateResponse } from '../to-occasion-estimate-response';
import { toOccasionListItemResponse } from '../to-occasion-list-item-response';
import { toOccasionResponse } from '../to-occasion-response';

/** The errors the estimate and `POST` share (contract §5.1). */
const DRAFT_ERRORS = [
  ErrorCode.FEATURE_DISABLED,
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.NOT_FOUND,
  ErrorCode.ADDRESS_NOT_COVERED,
  ErrorCode.DAY_NOT_AVAILABLE,
  ErrorCode.DAY_FULL,
  ErrorCode.OCCASION_PRODUCT_NOT_OFFERED,
  ErrorCode.PRODUCT_UNAVAILABLE,
  ErrorCode.SIZE_UNAVAILABLE,
  ErrorCode.OPTION_NOT_IN_PRODUCT,
  ErrorCode.INCOMPATIBLE_CUTTING_PACKAGING,
  ErrorCode.COOK_OPTION_INVALID,
  ErrorCode.FULFILMENT_NOT_SUPPORTED,
  ErrorCode.OCCASION_COOKING_MIXED,
  ErrorCode.ORDERING_PAUSED,
  ErrorCode.SERVICE_UNAVAILABLE,
  ...CUSTOMER_AUTH_ERRORS,
] as const;

const IDEMPOTENCY_KEY_SCHEMA = {
  type: 'string',
  format: 'uuid',
  example: '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90',
} as const;

/**
 * The customer's occasion requests (OCC-API-1, contract §5.1): what can be asked for and
 * when, the estimate, sending, the list and detail, accepting the quote, asking for a
 * change, cancelling, paying (#122). Only the caller's own requests (NOT_FOUND for another's). Behind
 * the `occasions` flag.
 */
@ApiTags(API_TAGS.customerOccasions.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('occasions')
@Controller('customer/occasions')
export class CustomerOccasionsController {
  constructor(
    private readonly listProducts: ListOccasionProductsUseCase,
    private readonly getAvailability: GetOccasionAvailabilityUseCase,
    private readonly estimate: EstimateOccasionUseCase,
    private readonly create: CreateOccasionRequestUseCase,
    private readonly listMine: ListMyOccasionsUseCase,
    private readonly getMine: GetMyOccasionUseCase,
    private readonly accept: AcceptOccasionQuoteUseCase,
    private readonly requestChange: RequestOccasionChangeUseCase,
    private readonly cancel: CancelMyOccasionUseCase,
    private readonly pay: PayOccasionUseCase,
    private readonly codBalance: ChooseOccasionCodBalanceUseCase,
  ) {}

  @Get('products')
  @ApiOperation({
    operationId: 'customerListOccasionProducts',
    summary: 'Products for an occasion',
    description:
      'Customer app, «اختر الذبيحة»: the products a request can ask for, in the admin’s order, in the public product shape (sizes, cuts, packagings, exclusions): build the animal chips from it. Empty while none is offered. Refused with FEATURE_DISABLED while the `occasions` flag is off.',
  })
  @ApiOkResponse({
    type: OccasionProductsResponseDto,
    description: 'The products.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async listOccasionProducts(): Promise<OccasionProductsResponseDto> {
    const products = await this.listProducts.execute();
    return { items: products.map(toPublicProductResponse) };
  }

  @Get('availability')
  @ApiOperation({
    operationId: 'customerGetOccasionAvailability',
    summary: 'Occasion days and windows',
    description:
      'Customer app, «الموعد»: the event days from the earliest (today + the lead days, one more after today’s cut-off) to the booking horizon, each `available`, `full` or `closed` with the carcasses left, the arrival windows, and for pickup the pickup point. Outside every zone `covered` is false and there are no days. NOT_FOUND for another customer’s address. Refused with FEATURE_DISABLED while the `occasions` flag is off.',
  })
  @ApiOkResponse({
    type: OccasionAvailabilityResponseDto,
    description: 'The days and windows.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async getOccasionAvailability(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: OccasionAvailabilityQueryDto,
  ): Promise<OccasionAvailabilityResponseDto> {
    return toOccasionAvailabilityResponse(
      await this.getAvailability.execute({
        userId: user.userId,
        fulfilment: query.fulfilment,
        addressId:
          query.fulfilment === 'delivery' ? (query.addressId ?? null) : null,
      }),
    );
  }

  @Post('estimate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerEstimateOccasion',
    summary: 'Price an occasion request',
    description:
      'Customer app, «ملخص الطلب» before sending: the lines priced (a missing cut or packaging is the product’s first), delivery, the VAT inside, the deposit and balance, and whether sending it would wait for an admin quote. Nothing is stored. Only `lines` is required, so it can be priced before the day and place are picked; every other field is checked as sending checks it, only when sent. Refused with FEATURE_DISABLED while the `occasions` flag is off.',
  })
  @ApiOkResponse({
    type: OccasionEstimateResponseDto,
    description: 'The estimate.',
  })
  @ApiErrorResponses(...DRAFT_ERRORS)
  async estimateOccasion(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: EstimateOccasionDto,
  ): Promise<OccasionEstimateResponseDto> {
    return toOccasionEstimateResponse(
      await this.estimate.execute(toEstimateCommand(user.userId, body)),
    );
  }

  @Post()
  @ApiOperation({
    operationId: 'customerCreateOccasionRequest',
    summary: 'Send an occasion request',
    description:
      'Customer app, «إرسال الطلب»: checked and priced as the estimate. Under the review thresholds and without notes it is `quoted` at once at the estimate (accept it before `quoteExpiresAt`); otherwise `needs_quote` until an admin prices it («سيتم مراجعة طلبك وتسعيره»). The day’s capacity is checked, not held (held at the first payment). A retry with the same `Idempotency-Key` answers the first request. Refused with FEATURE_DISABLED while the `occasions` flag is off.',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'A UUID the app makes once per attempt and sends again on a retry of the same attempt: the same key and body answer the first request again, the same key with another body is IDEMPOTENCY_KEY_REUSED; a refusal is not kept. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.',
    schema: IDEMPOTENCY_KEY_SCHEMA,
  })
  @ApiCreatedResponse({
    type: OccasionResponseDto,
    description: 'The request, `quoted` or `needs_quote`.',
  })
  @ApiErrorResponses(
    ...DRAFT_ERRORS,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.TRANSACTION_CONFLICT,
  )
  async createOccasionRequest(
    @CurrentUser() user: AuthenticatedUser,
    @IdempotencyKey() idempotencyKey: string,
    @Body() body: CreateOccasionRequestDto,
  ): Promise<OccasionResponseDto> {
    return toOccasionResponse(
      await this.create.execute({
        ...toDraftCommand(user.userId, body),
        idempotencyKey,
      }),
    );
  }

  @Get()
  @ApiOperation({
    operationId: 'customerListOccasionRequests',
    summary: 'My occasion requests',
    description:
      'Customer app, «طلبات المناسبات»: newest first, each with its total and next action. A quote that ran out shows `expired`. Refused with FEATURE_DISABLED while the `occasions` flag is off.',
  })
  @ApiOkResponse({
    type: OccasionPageResponseDto,
    description: 'One page of requests.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async listOccasionRequests(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PageQueryDto,
  ): Promise<OccasionPageResponseDto> {
    const { page, now, pickupPoint, contexts } = await this.listMine.execute(
      user.userId,
      toPageRequest(query),
    );
    return {
      items: page.items.map((request) =>
        toOccasionListItemResponse(
          request,
          now,
          pickupPoint,
          contexts.get(request.id),
        ),
      ),
      nextCursor: toNextCursor(page),
    };
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'customerGetOccasionRequest',
    summary: 'An occasion request',
    description:
      'Customer app, «تفاصيل طلب المناسبة»: the lines, price, quote, payments, what can be done now (`allowedActions`) and the timeline. A quote that ran out is expired on this read. NOT_FOUND for an unknown id or another customer’s. Refused with FEATURE_DISABLED while the `occasions` flag is off.',
  })
  @ApiOkResponse({ type: OccasionResponseDto, description: 'The request.' })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async getOccasionRequest(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<OccasionResponseDto> {
    return toOccasionResponse(
      await this.getMine.execute(user.userId, params.id),
    );
  }

  @Post(':id/accept-quote')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerAcceptOccasionQuote',
    summary: 'Accept the quote',
    description:
      'Customer app, «قبول العرض»: `quoted` → `accepted`; then pay before `quoteExpiresAt`. OCCASION_QUOTE_EXPIRED once the quote ran out (exactly at `quoteExpiresAt` too; the request then reads `expired`); OCCASION_ACTION_NOT_ALLOWED from any other status. NOT_FOUND for another customer’s. Refused with FEATURE_DISABLED while the `occasions` flag is off.',
  })
  @ApiOkResponse({
    type: OccasionResponseDto,
    description: 'The request, `accepted`.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.OCCASION_QUOTE_EXPIRED,
    ErrorCode.OCCASION_ACTION_NOT_ALLOWED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async acceptOccasionQuote(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<OccasionResponseDto> {
    return toOccasionResponse(
      await this.accept.execute(user.userId, params.id),
    );
  }

  @Post(':id/request-change')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerRequestOccasionChange',
    summary: 'Ask for another quote',
    description:
      'Customer app, «طلب تعديل»: from `quoted` or `expired` back to `needs_quote` with the note (`reviewReason: change_request`); the old quote is cleared and stays in the timeline. OCCASION_ACTION_NOT_ALLOWED from any other status; OCCASION_COOKING_MIXED (`details.lineIndex`) for a request mixing cooked and raw lines (made before that rule). NOT_FOUND for another customer’s. Refused with FEATURE_DISABLED while the `occasions` flag is off.',
  })
  @ApiOkResponse({
    type: OccasionResponseDto,
    description: 'The request, `needs_quote`.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.OCCASION_ACTION_NOT_ALLOWED,
    ErrorCode.OCCASION_COOKING_MIXED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async requestOccasionChange(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: RequestOccasionChangeDto,
  ): Promise<OccasionResponseDto> {
    return toOccasionResponse(
      await this.requestChange.execute(user.userId, params.id, body.note),
    );
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerCancelOccasionRequest',
    summary: 'Cancel an occasion request',
    description:
      'Customer app, «إلغاء الطلب»: to `cancelled`. Before any payment (`needs_quote`, `quoted`, `accepted`, `expired`) nothing is refunded, and an order still waiting for its first payment is cancelled with it. After a payment, while the order is `new` or `confirmed`, the order is cancelled and everything paid is refunded (`refundTo`: `card` by default, newest payment first, any rest to the wallet; `wallet`: all to the wallet); `refundOnCancelHalalas` in the detail says how much. Once the order is `preparing` or later: CANCEL_NOT_ALLOWED. Any other status: OCCASION_ACTION_NOT_ALLOWED. Needs only the `occasions` flag, not `cancellation`. A retry with the same `Idempotency-Key` and body answers the first result and refunds once. NOT_FOUND for another customer’s. Refused with FEATURE_DISABLED while the `occasions` flag is off.',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'A UUID made once per attempt and sent again on a retry of it: the same key with the same body answers the first result and refunds once. A different body gives IDEMPOTENCY_KEY_REUSED. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.',
    schema: IDEMPOTENCY_KEY_SCHEMA,
  })
  @ApiOkResponse({
    type: OccasionResponseDto,
    description: 'The request, `cancelled`.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.OCCASION_ACTION_NOT_ALLOWED,
    ErrorCode.CANCEL_NOT_ALLOWED,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async cancelOccasionRequest(
    @CurrentUser() user: AuthenticatedUser,
    @IdempotencyKey() idempotencyKey: string,
    @Param() params: IdParamDto,
    @Body() body: CancelOccasionRequestDto,
  ): Promise<OccasionResponseDto> {
    return toOccasionResponse(
      await this.cancel.execute({
        userId: user.userId,
        requestId: params.id,
        idempotencyKey,
        reason: body.reason ?? null,
        refundTo: body.refundTo ?? null,
      }),
    );
  }
  @Post(':id/pay')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerPayOccasionRequest',
    summary: 'Pay a part of an occasion request',
    description:
      'Customer app, «ادفع العربون» / «ادفع كامل المبلغ» / «ادفع الباقي»: starts an online payment of the part (contract §5.1, §6.1). The first payment (`deposit` or `full`, from `accepted` before `quoteExpiresAt`) holds the carcasses on the event day (DAY_FULL when they no longer fit, nothing charged) and makes the order; `balance` is paid after the deposit (`deposit_paid`). Open `payment.nextAction.redirectUrl`; after the return, re-read GET …/:id. The part is not payable now: OCCASION_ACTION_NOT_ALLOWED (`details.action`); a first payment at or after `quoteExpiresAt`: OCCASION_QUOTE_EXPIRED; another attempt of the deposit or full payment (or of the balance) under 10 minutes old: PAYMENT_IN_PROGRESS (`details.paymentId`), while the same part and method again answers that attempt; an attempt 10 minutes old, asked of the provider first, is cancelled and a new one starts; an order cancelled meanwhile: OCCASION_ACTION_NOT_ALLOWED; no online payments: PAYMENT_METHOD_NOT_AVAILABLE. A retry with the same `Idempotency-Key` and body answers the same payment. NOT_FOUND for another customer’s. Refused with FEATURE_DISABLED while the `occasions` flag is off.',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'A UUID made once per attempt and sent again on a retry of it: the same key with the same body answers the same payment. A different body gives IDEMPOTENCY_KEY_REUSED. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.',
    schema: IDEMPOTENCY_KEY_SCHEMA,
  })
  @ApiOkResponse({
    type: OccasionWithPaymentResponseDto,
    description: 'The request and its payment attempt.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.OCCASION_ACTION_NOT_ALLOWED,
    ErrorCode.OCCASION_QUOTE_EXPIRED,
    ErrorCode.DAY_FULL,
    ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE,
    ErrorCode.PAYMENT_IN_PROGRESS,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async payOccasionRequest(
    @CurrentUser() user: AuthenticatedUser,
    @IdempotencyKey() idempotencyKey: string,
    @Param() params: IdParamDto,
    @Body() body: PayOccasionDto,
  ): Promise<OccasionWithPaymentResponseDto> {
    const { occasion, payment, nextAction } = await this.pay.execute({
      userId: user.userId,
      requestId: params.id,
      idempotencyKey,
      part: body.part,
      method: body.method,
      channel: body.channel ?? 'app',
      locale: body.locale ?? 'ar',
    });
    return {
      occasion: toOccasionResponse(occasion),
      payment: {
        id: payment.id,
        method: payment.method,
        status: payment.status,
        amountHalalas: payment.amount.halalas,
        nextAction,
        createdAt: payment.createdAt,
      },
    };
  }

  @Post(':id/balance-cod')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerChooseOccasionCodBalance',
    summary: 'Pay the balance of an occasion request in cash',
    description:
      'Customer app, «ادفع الباقي كاش عند الاستلام»: from `deposit_paid`, the balance is collected in cash at delivery or pickup; the request becomes `scheduled` with `balanceMethod: cod`. Offered only while cash on delivery is on for occasions and the balance is within its cap (`paymentMethods` holds `cod`), else PAYMENT_METHOD_NOT_AVAILABLE. A card attempt of the balance under 10 minutes old is PAYMENT_IN_PROGRESS (`details.paymentId`); an older one is cancelled first, and a capture of it that still arrives is refunded whole. Another status: OCCASION_ACTION_NOT_ALLOWED. NOT_FOUND for another customer’s. Refused with FEATURE_DISABLED while the `occasions` flag is off.',
  })
  @ApiOkResponse({
    type: OccasionResponseDto,
    description: 'The request, `scheduled`, the balance `cod`.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.OCCASION_ACTION_NOT_ALLOWED,
    ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE,
    ErrorCode.PAYMENT_IN_PROGRESS,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async chooseOccasionCodBalance(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<OccasionResponseDto> {
    return toOccasionResponse(
      await this.codBalance.execute(user.userId, params.id),
    );
  }
}

/** The command of a `POST` body; `addressId` only for delivery. */
function toDraftCommand(
  userId: string,
  body: CreateOccasionRequestDto,
): OccasionDraftCommand {
  return {
    userId,
    typeId: body.typeId,
    hostName: body.hostName,
    guestCount: body.guestCount ?? null,
    eventDate: body.eventDate,
    window: { start: body.window.start, end: body.window.end },
    fulfilment: body.fulfilment,
    addressId: body.fulfilment === 'delivery' ? (body.addressId ?? null) : null,
    locationNote: body.locationNote ?? null,
    notes: body.notes ?? null,
    lines: toLineCommands(body.lines),
  };
}

/** The command of an `/estimate` body: what is left out is null and not checked; delivery by default. */
function toEstimateCommand(
  userId: string,
  body: EstimateOccasionDto,
): OccasionEstimateCommand {
  const fulfilment = body.fulfilment ?? 'delivery';
  return {
    userId,
    typeId: body.typeId ?? null,
    eventDate: body.eventDate ?? null,
    window:
      body.window === undefined
        ? null
        : { start: body.window.start, end: body.window.end },
    fulfilment,
    addressId: fulfilment === 'delivery' ? (body.addressId ?? null) : null,
    notes: body.notes ?? null,
    lines: toLineCommands(body.lines),
  };
}

function toLineCommands(
  lines: readonly OccasionLineInputDto[],
): OccasionDraftLineCommand[] {
  return lines.map((line) => ({
    productId: line.productId,
    sizeId: line.sizeId,
    quantity: line.quantity,
    cuttingStyleId: line.cuttingStyleId ?? null,
    packaging: line.packaging ?? null,
    exclusionItemIds: line.exclusionItemIds ?? [],
    cookDishId: line.cookDishId ?? null,
  }));
}
