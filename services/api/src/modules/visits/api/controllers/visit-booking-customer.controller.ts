import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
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
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { RequireFeature } from '@modules/settings';
import { CancelMyVisitBookingUseCase } from '../../application/cancel-my-visit-booking.use-case';
import { CreateVisitBookingUseCase } from '../../application/create-visit-booking.use-case';
import { GetMyVisitBookingUseCase } from '../../application/get-my-visit-booking.use-case';
import { ListMyVisitBookingsUseCase } from '../../application/list-my-visit-bookings.use-case';
import { PayVisitBookingUseCase } from '../../application/pay-visit-booking.use-case';
import { CancelMyVisitBookingDto } from '../dto/cancel-my-visit-booking.dto';
import { CreateVisitBookingDto } from '../dto/create-visit-booking.dto';
import { ListMyVisitBookingsQueryDto } from '../dto/list-my-visit-bookings-query.dto';
import { PayVisitBookingDto } from '../dto/pay-visit-booking.dto';
import { VisitBookingPageResponseDto } from '../dto/visit-booking-page-response.dto';
import { VisitBookingResponseDto } from '../dto/visit-booking-response.dto';
import { toVisitBookingResponse } from '../to-visit-booking-response';

const IDEMPOTENCY_HEADER = {
  name: 'Idempotency-Key',
  required: true,
  description:
    'A UUID the app makes once per attempt and sends again on a retry of it: the same key and body answer that booking as it is now; the same key with another body is IDEMPOTENCY_KEY_REUSED. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.',
  schema: {
    type: 'string',
    format: 'uuid',
    example: '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90',
  },
} as const;

/**
 * The customer's farm visit bookings (VIS-API-1, visits.md §5.2): booking a slot, paying
 * the fee, the bookings and cancelling. Behind the `visits` flag. Every action answers
 * the booking as the next GET does.
 */
@ApiTags(API_TAGS.customerVisits.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('visits')
@Controller('customer/visits')
export class VisitBookingCustomerController {
  constructor(
    private readonly createUseCase: CreateVisitBookingUseCase,
    private readonly payUseCase: PayVisitBookingUseCase,
    private readonly listUseCase: ListMyVisitBookingsUseCase,
    private readonly getUseCase: GetMyVisitBookingUseCase,
    private readonly cancelUseCase: CancelMyVisitBookingUseCase,
    @Inject(paymentsConfig.KEY) private readonly config: PaymentsConfig,
  ) {}

  @Post()
  @ApiOperation({
    operationId: 'customerCreateVisitBooking',
    summary: 'Book a farm visit',
    description:
      'Customer app, «احجز زيارة» → confirm. A free visit, or one paid from the wallet (the whole fee), answers `booked` with `payment` null. `mada`/`card` answers `pending_payment`: the seats are held for 15 minutes and `payment.nextAction.redirectUrl` opens the hosted page. Refusals keep nothing: VISIT_SLOT_NOT_AVAILABLE (`details.reason`), VISIT_VISITORS_LIMIT (`details.max`), SLOT_FULL (`details: {date, start, remaining}`), VISIT_ALREADY_BOOKED (`details.bookingId`), WALLET_INSUFFICIENT, PAYMENT_METHOD_NOT_AVAILABLE (`applepay`, or `wallet` while the wallet is off).',
  })
  @ApiHeader(IDEMPOTENCY_HEADER)
  @ApiCreatedResponse({
    type: VisitBookingResponseDto,
    description: 'The booking.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.VISIT_SLOT_NOT_AVAILABLE,
    ErrorCode.VISIT_VISITORS_LIMIT,
    ErrorCode.SLOT_FULL,
    ErrorCode.VISIT_ALREADY_BOOKED,
    ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE,
    ErrorCode.WALLET_INSUFFICIENT,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @IdempotencyKey() idempotencyKey: string,
    @Body() body: CreateVisitBookingDto,
  ): Promise<VisitBookingResponseDto> {
    this.assertWebReturnConfigured(body);
    return toVisitBookingResponse(
      await this.createUseCase.execute(
        {
          userId: user.userId,
          idempotencyKey,
          vendorId: body.vendorId,
          date: body.date,
          start: body.start,
          visitors: body.visitors,
          ...(body.method === undefined ? {} : { method: body.method }),
          ...(body.channel === undefined ? {} : { channel: body.channel }),
          ...(body.locale === undefined ? {} : { locale: body.locale }),
        },
        body.locale ?? 'ar',
      ),
    );
  }

  @Post(':id/pay')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerPayVisitBooking',
    summary: 'Pay a pending visit booking',
    description:
      'Customer app, booking detail → «ادفع». Only while `pending_payment` (VISIT_ACTION_NOT_ALLOWED otherwise); the hold does not move. With an attempt open, the same method answers its page again and another method, `wallet` too, is PAYMENT_IN_PROGRESS (`details.paymentId`). After 10 minutes the provider is asked and a dead attempt is closed so a new one opens. `wallet` with none open pays and books.',
  })
  @ApiHeader(IDEMPOTENCY_HEADER)
  @ApiOkResponse({ type: VisitBookingResponseDto, description: 'The booking.' })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.VISIT_ACTION_NOT_ALLOWED,
    ErrorCode.PAYMENT_IN_PROGRESS,
    ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE,
    ErrorCode.WALLET_INSUFFICIENT,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async pay(
    @CurrentUser() user: AuthenticatedUser,
    @IdempotencyKey() idempotencyKey: string,
    @Param() params: IdParamDto,
    @Body() body: PayVisitBookingDto,
  ): Promise<VisitBookingResponseDto> {
    this.assertWebReturnConfigured(body);
    return toVisitBookingResponse(
      await this.payUseCase.execute(
        {
          userId: user.userId,
          bookingId: params.id,
          idempotencyKey,
          method: body.method,
          ...(body.channel === undefined ? {} : { channel: body.channel }),
          ...(body.locale === undefined ? {} : { locale: body.locale }),
        },
        body.locale ?? 'ar',
      ),
    );
  }

  @Get()
  @ApiOperation({
    operationId: 'customerListVisitBookings',
    summary: 'My visit bookings',
    description:
      'Customer app, profile → «زياراتي»: `upcoming` (default) the active bookings from today on, soonest first; `past` the rest, newest first.',
  })
  @ApiOkResponse({
    type: VisitBookingPageResponseDto,
    description: 'One page of bookings.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListMyVisitBookingsQueryDto,
  ): Promise<VisitBookingPageResponseDto> {
    const page = await this.listUseCase.execute(
      user.userId,
      query.when ?? 'upcoming',
      toPageRequest(query),
    );
    return {
      items: page.items.map(toVisitBookingResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'customerGetVisitBooking',
    summary: 'A visit booking',
    description:
      'Customer app, booking detail (poll after the payment page closes). NOT_FOUND for an unknown id or another customer’s.',
  })
  @ApiOkResponse({ type: VisitBookingResponseDto, description: 'The booking.' })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async get(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<VisitBookingResponseDto> {
    return toVisitBookingResponse(
      await this.getUseCase.execute(user.userId, params.id),
    );
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerCancelVisitBooking',
    summary: 'Cancel a visit booking',
    description:
      'Customer app, booking detail → «إلغاء الحجز». From `pending_payment`, or `booked` before `startsAt`. At least 24 h before (`freeCancelUntil`) the whole fee goes back to the card or the wallet; later, nothing. A repeat on a cancelled booking answers it and refunds nothing more. VISIT_ACTION_NOT_ALLOWED otherwise.',
  })
  @ApiOkResponse({ type: VisitBookingResponseDto, description: 'The booking.' })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.VISIT_ACTION_NOT_ALLOWED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: CancelMyVisitBookingDto,
  ): Promise<VisitBookingResponseDto> {
    return toVisitBookingResponse(
      await this.cancelUseCase.execute(
        user.userId,
        params.id,
        body.reason || null,
      ),
    );
  }

  private assertWebReturnConfigured(
    body: Readonly<{ channel?: 'app' | 'web'; method?: string }>,
  ): void {
    if (
      body.channel !== 'web' ||
      (body.method !== 'mada' && body.method !== 'card')
    )
      return;
    if (!this.config.webBaseUrl)
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE);
  }
}
