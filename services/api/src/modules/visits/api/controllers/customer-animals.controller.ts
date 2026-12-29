import {
  Body,
  Controller,
  Get,
  Headers,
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
import { ErrorCode } from '@common/errors/error-code.enum';
import { resolveLanguage } from '@common/i18n/resolve-language';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import {
  CheckoutDayListResponseDto,
  CheckoutPaymentResponseUseCase,
  OrderWithPaymentResponseDto,
  toCheckoutDayListResponse,
} from '@modules/checkout';
import { OrderDetailResponder } from '@modules/orders';
import { RequireFeature } from '@modules/settings';
import type { QuoteAnimalOrderCommand } from '../../application/quote-animal-order-command.type';
import { CancelMyReservedAnimalUseCase } from '../../application/cancel-my-reserved-animal.use-case';
import { GetAnimalOptionsUseCase } from '../../application/get-animal-options.use-case';
import { GetMyReservedAnimalUseCase } from '../../application/get-my-reserved-animal.use-case';
import { LinkAnimalOccasionUseCase } from '../../application/link-animal-occasion.use-case';
import { ListAnimalDaysUseCase } from '../../application/list-animal-days.use-case';
import { ListMyReservedAnimalsUseCase } from '../../application/list-my-reserved-animals.use-case';
import { PayAnimalDepositUseCase } from '../../application/pay-animal-deposit.use-case';
import { QuoteAnimalOrderUseCase } from '../../application/quote-animal-order.use-case';
import { ScheduleAnimalUseCase } from '../../application/schedule-animal.use-case';
import { AnimalDaysQueryDto } from '../dto/animal-days-query.dto';
import { AnimalOptionsResponseDto } from '../dto/animal-options-response.dto';
import { AnimalQuoteRequestDto } from '../dto/animal-quote-request.dto';
import { AnimalQuoteResponseDto } from '../dto/animal-quote-response.dto';
import { AnimalWithPaymentResponseDto } from '../dto/animal-with-payment-response.dto';
import { LinkAnimalOccasionDto } from '../dto/link-animal-occasion.dto';
import { ListReservedAnimalsQueryDto } from '../dto/list-reserved-animals-query.dto';
import { PayAnimalDepositDto } from '../dto/pay-animal-deposit.dto';
import { ReservedAnimalPageResponseDto } from '../dto/reserved-animal-page-response.dto';
import { ReservedAnimalResponseDto } from '../dto/reserved-animal-response.dto';
import { ScheduleAnimalDto } from '../dto/schedule-animal.dto';
import { toAnimalDepositPaymentResponse } from '../to-animal-deposit-payment-response';
import { toAnimalOptionsResponse } from '../to-animal-options-response';
import { toAnimalQuoteResponse } from '../to-animal-quote-response';
import { toReservedAnimalResponse } from '../to-reserved-animal-response';

/** What every route here can answer: the flag, the database, auth. */
const CUSTOMER_ANIMAL_ERRORS = [
  ErrorCode.FEATURE_DISABLED,
  ErrorCode.SERVICE_UNAVAILABLE,
  ...CUSTOMER_AUTH_ERRORS,
] as const;

/** The errors of a route on one animal: its id, another customer's, its status. */
const ONE_ANIMAL_ERRORS = [
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.NOT_FOUND,
  ErrorCode.ANIMAL_STATUS_CONFLICT,
  ...CUSTOMER_ANIMAL_ERRORS,
] as const;

/** The errors of the slaughter choices the quote and the schedule check. */
const CHOICE_ERRORS = [
  ErrorCode.PRODUCT_UNAVAILABLE,
  ErrorCode.SIZE_UNAVAILABLE,
  ErrorCode.ADDRESS_NOT_COVERED,
  ErrorCode.FULFILMENT_NOT_SUPPORTED,
  ErrorCode.OPTION_REQUIRED,
  ErrorCode.OPTION_NOT_IN_PRODUCT,
  ErrorCode.INCOMPATIBLE_CUTTING_PACKAGING,
] as const;

const IDEMPOTENCY_KEY_HEADER = {
  name: 'Idempotency-Key',
  required: true,
  description:
    'A UUID the app makes once per attempt and sends again on a retry of the same attempt: the same key and body answer the first result again, the same key with another body is IDEMPOTENCY_KEY_REUSED. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.',
  schema: {
    type: 'string',
    format: 'uuid',
    example: '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90',
  },
} as const;

/**
 * The customer's reserved animals («مواشيّ», VIS-API-2 #167, animals.md §4.2–4.4): the
 * list and detail, the deposit, cancelling, scheduling the slaughter without the cart, and
 * linking to an occasion request. Only the caller's own (NOT_FOUND for another's). Behind
 * the `visits` flag.
 */
@ApiTags(API_TAGS.customerAnimals.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('visits')
@Controller('customer/animals')
export class CustomerAnimalsController {
  constructor(
    private readonly listMine: ListMyReservedAnimalsUseCase,
    private readonly getMine: GetMyReservedAnimalUseCase,
    private readonly payDeposit: PayAnimalDepositUseCase,
    private readonly cancelMine: CancelMyReservedAnimalUseCase,
    private readonly listDays: ListAnimalDaysUseCase,
    private readonly getOptions: GetAnimalOptionsUseCase,
    private readonly quote: QuoteAnimalOrderUseCase,
    private readonly schedule: ScheduleAnimalUseCase,
    private readonly linkOccasion: LinkAnimalOccasionUseCase,
    private readonly orderDetail: OrderDetailResponder,
    private readonly paymentResponse: CheckoutPaymentResponseUseCase,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'customerListReservedAnimals',
    summary: 'My animals',
    description:
      'Customer app, «مواشيّ»: the animals vendors registered for the customer, newest first, optionally of one status.',
  })
  @ApiOkResponse({
    type: ReservedAnimalPageResponseDto,
    description: 'One page of animals.',
  })
  @ApiErrorResponses(ErrorCode.VALIDATION_FAILED, ...CUSTOMER_ANIMAL_ERRORS)
  async listAnimals(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListReservedAnimalsQueryDto,
  ): Promise<ReservedAnimalPageResponseDto> {
    const page = await this.listMine.execute({
      userId: user.userId,
      status: query.status ?? null,
      page: toPageRequest(query),
    });
    return {
      items: page.items.map(toReservedAnimalResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'customerGetReservedAnimal',
    summary: 'An animal',
    description:
      'Customer app, the animal’s detail with `allowedActions` (show only these); also polled after the deposit payment page closes. NOT_FOUND for an unknown id or another customer’s.',
  })
  @ApiOkResponse({
    type: ReservedAnimalResponseDto,
    description: 'The animal.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ...CUSTOMER_ANIMAL_ERRORS,
  )
  async getAnimal(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<ReservedAnimalResponseDto> {
    return toReservedAnimalResponse(
      await this.getMine.execute({ userId: user.userId, animalId: params.id }),
    );
  }

  @Post(':id/pay-deposit')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerPayAnimalDeposit',
    summary: 'Pay the deposit',
    description:
      'Customer app, «ادفع العربون», only while `reserved` (else ANIMAL_STATUS_CONFLICT) and before `depositDueAt` (else ANIMAL_DEPOSIT_EXPIRED). `mada` or `card` start a hosted payment (`payment.nextAction`); the animal stays `reserved` with `paymentPending` until the capture. `wallet` pays the whole deposit at once (no split; WALLET_INSUFFICIENT below it, FEATURE_DISABLED while the `wallet` flag is off) and answers `payment` null with the animal `deposit_paid`. The same Idempotency-Key reopens the same attempt; a new key while one is `initiated` cancels that attempt first.',
  })
  @ApiHeader(IDEMPOTENCY_KEY_HEADER)
  @ApiOkResponse({
    type: AnimalWithPaymentResponseDto,
    description: 'The animal and its deposit payment attempt.',
  })
  @ApiErrorResponses(
    ...ONE_ANIMAL_ERRORS,
    ErrorCode.ANIMAL_DEPOSIT_EXPIRED,
    ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE,
    ErrorCode.WALLET_INSUFFICIENT,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.TRANSACTION_CONFLICT,
  )
  async payAnimalDeposit(
    @CurrentUser() user: AuthenticatedUser,
    @IdempotencyKey() idempotencyKey: string,
    @Param() params: IdParamDto,
    @Body() body: PayAnimalDepositDto,
  ): Promise<AnimalWithPaymentResponseDto> {
    const paid = await this.payDeposit.execute({
      userId: user.userId,
      animalId: params.id,
      idempotencyKey,
      method: body.method,
      channel: body.channel ?? 'app',
      locale: body.locale ?? 'ar',
    });
    return {
      animal: toReservedAnimalResponse(
        await this.getMine.execute({
          userId: user.userId,
          animalId: paid.animalId,
        }),
      ),
      payment:
        paid.payment === null
          ? null
          : toAnimalDepositPaymentResponse(paid.payment),
    };
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerCancelReservedAnimal',
    summary: 'Cancel my animal',
    description:
      'Customer app, while `reserved` or `deposit_paid` (else ANIMAL_STATUS_CONFLICT). A paid deposit is not refunded: confirm first («العربون غير مسترد بعد الدفع. متأكد تبي تلغي؟»). A pending deposit payment is cancelled at the provider.',
  })
  @ApiOkResponse({
    type: ReservedAnimalResponseDto,
    description: 'The animal, `cancelled`.',
  })
  @ApiErrorResponses(...ONE_ANIMAL_ERRORS, ErrorCode.TRANSACTION_CONFLICT)
  async cancelAnimal(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<ReservedAnimalResponseDto> {
    return toReservedAnimalResponse(
      await this.cancelMine.execute({
        userId: user.userId,
        animalId: params.id,
      }),
    );
  }

  @Get(':id/days')
  @ApiOperation({
    operationId: 'customerListAnimalDays',
    summary: 'Days for the slaughter',
    description:
      'Customer app, the schedule screen, while `reserved` or `deposit_paid` (else ANIMAL_STATUS_CONFLICT): the carcass days of the animal’s vendor in the checkout days’ shape; a day with no carcass left is `FULL`, and `slots` is always empty. `deliveryAddressId` is required for delivery; NOT_FOUND for another customer’s address.',
  })
  @ApiOkResponse({
    type: CheckoutDayListResponseDto,
    description: 'The days.',
  })
  @ApiErrorResponses(...ONE_ANIMAL_ERRORS)
  async listAnimalDays(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Query() query: AnimalDaysQueryDto,
  ): Promise<CheckoutDayListResponseDto> {
    return toCheckoutDayListResponse(
      await this.listDays.execute({
        userId: user.userId,
        animalId: params.id,
        method: query.method,
        deliveryAddressId:
          query.method === 'delivery'
            ? (query.deliveryAddressId ?? null)
            : null,
      }),
    );
  }

  @Get(':id/options')
  @ApiOperation({
    operationId: 'customerGetAnimalOptions',
    summary: 'Slaughter choices',
    description:
      'Customer app, the schedule screen, only while `deposit_paid` (else ANIMAL_STATUS_CONFLICT): the cuts, packagings with their prices and "without" items of the animal’s product and size, the fulfilment methods, and the pickup point.',
  })
  @ApiOkResponse({
    type: AnimalOptionsResponseDto,
    description: 'The choices.',
  })
  @ApiErrorResponses(...ONE_ANIMAL_ERRORS, ErrorCode.PRODUCT_UNAVAILABLE)
  async getAnimalOptions(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<AnimalOptionsResponseDto> {
    return toAnimalOptionsResponse(
      await this.getOptions.execute({
        userId: user.userId,
        animalId: params.id,
      }),
    );
  }

  @Post(':id/quote')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerQuoteAnimalOrder',
    summary: 'Price the slaughter order',
    description:
      'Customer app, the schedule summary, only while `deposit_paid` (else ANIMAL_STATUS_CONFLICT): agreed + packaging + delivery − deposit − visit-fee credit, the VAT inside the whole sale, whether the day can be taken now (`isAvailable`, `reason`), and the payment methods for the total. Nothing is held or created.',
  })
  @ApiOkResponse({
    type: AnimalQuoteResponseDto,
    description: 'The price.',
  })
  @ApiErrorResponses(...ONE_ANIMAL_ERRORS, ...CHOICE_ERRORS)
  async quoteAnimalOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: AnimalQuoteRequestDto,
  ): Promise<AnimalQuoteResponseDto> {
    return toAnimalQuoteResponse(
      await this.quote.execute(toQuoteCommand(user.userId, params.id, body)),
    );
  }

  @Post(':id/schedule')
  @ApiOperation({
    operationId: 'customerScheduleAnimal',
    summary: 'Schedule the slaughter',
    description:
      'Customer app, «تأكيد الموعد», only while `deposit_paid` (else ANIMAL_STATUS_CONFLICT): creates a carcass order of one line (agreed + packaging) for the animal’s vendor, takes one carcass of the day’s capacity, and the animal becomes `scheduled`. Paid as place-order (same methods, wallet part and cash rules; no coupon or points); pay it again with customerCreateOrderPayment. A total of 0 creates the order `new` with `payment` null. Unpaid within 15 minutes or cancelled before slaughter, the animal goes back to `deposit_paid`. The same Idempotency-Key answers the same order. NOT_FOUND carries `details.resource`: `animal` (not this customer’s, or gone) or `address` (`fulfilment.addressId` is not one of the customer’s addresses).',
  })
  @ApiHeader(IDEMPOTENCY_KEY_HEADER)
  @ApiCreatedResponse({
    type: OrderWithPaymentResponseDto,
    description: 'The order and its payment attempt, as place-order answers.',
  })
  @ApiErrorResponses(
    ...ONE_ANIMAL_ERRORS,
    ...CHOICE_ERRORS,
    ErrorCode.PROFILE_INCOMPLETE,
    ErrorCode.ACCOUNT_DISABLED,
    ErrorCode.DAY_FULL,
    ErrorCode.DAY_NOT_AVAILABLE,
    ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE,
    ErrorCode.WALLET_INSUFFICIENT,
    ErrorCode.ORDERING_PAUSED,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.TRANSACTION_CONFLICT,
  )
  async scheduleAnimal(
    @CurrentUser() user: AuthenticatedUser,
    @IdempotencyKey() idempotencyKey: string,
    @Headers('accept-language') language: string | undefined,
    @Param() params: IdParamDto,
    @Body() body: ScheduleAnimalDto,
  ): Promise<OrderWithPaymentResponseDto> {
    const order = await this.schedule.execute({
      ...toQuoteCommand(user.userId, params.id, body),
      idempotencyKey,
      paymentMethod: body.paymentMethod,
      walletAmountHalalas: body.walletAmountHalalas ?? 0,
      channel: body.channel ?? 'app',
      locale: body.locale ?? 'ar',
    });
    const web = body.channel === 'web';
    // As place-order answers: the order as its next GET, the payment with its hosted page.
    return {
      payment: await this.paymentResponse.execute(
        order,
        web ? (body.locale ?? 'ar') : resolveLanguage(language),
        undefined,
        undefined,
        false,
        web ? (body.locale ?? 'ar') : undefined,
      ),
      order: await this.orderDetail.customer(order),
    };
  }

  @Post(':id/link-occasion')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerLinkAnimalOccasion',
    summary: 'Link my animal to an occasion request',
    description:
      'Customer app, only while `deposit_paid` (else ANIMAL_STATUS_CONFLICT) and the `occasions` flag is on (else FEATURE_DISABLED, `details.feature: "occasions"`): the animal becomes `linked_occasion`, and its deposit and credit count as paid toward the request. ANIMAL_NOT_LINKABLE (`details.reason`: `vendor_not_platform`, `occasion_not_open`, `occasion_has_animal`); ANIMAL_OCCASION_COOKED (409) for a request with a cooked line (filter on the list’s `hasCooking`). NOT_FOUND for an unknown request or another customer’s.',
  })
  @ApiOkResponse({
    type: ReservedAnimalResponseDto,
    description: 'The animal, `linked_occasion`.',
  })
  @ApiErrorResponses(
    ...ONE_ANIMAL_ERRORS,
    ErrorCode.ANIMAL_NOT_LINKABLE,
    ErrorCode.ANIMAL_OCCASION_COOKED,
    ErrorCode.TRANSACTION_CONFLICT,
  )
  async linkAnimalOccasion(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: LinkAnimalOccasionDto,
  ): Promise<ReservedAnimalResponseDto> {
    return toReservedAnimalResponse(
      await this.linkOccasion.execute({
        userId: user.userId,
        animalId: params.id,
        occasionRequestId: body.occasionRequestId,
      }),
    );
  }
}

/** The quote's choices from the body: the address only for delivery. */
function toQuoteCommand(
  userId: string,
  animalId: string,
  body: AnimalQuoteRequestDto,
): QuoteAnimalOrderCommand {
  return {
    userId,
    animalId,
    fulfilment: {
      method: body.fulfilment.method,
      addressId:
        body.fulfilment.method === 'delivery'
          ? (body.fulfilment.addressId ?? null)
          : null,
      date: body.fulfilment.date,
    },
    cuttingStyleId: body.cuttingStyleId ?? null,
    packaging: body.packaging ?? null,
    exclusionItemIds: body.exclusionItemIds ?? [],
    notes: body.notes ?? null,
  };
}
