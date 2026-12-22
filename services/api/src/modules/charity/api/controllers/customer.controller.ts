import {
  Body,
  Controller,
  Get,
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
import { PageQueryDto } from '@common/dto/page-query.dto';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { CreateCharityContributionUseCase } from '../../application/create-charity-contribution.use-case';
import { GetMyCharityContributionUseCase } from '../../application/get-my-charity-contribution.use-case';
import { ListMyCharityContributionsUseCase } from '../../application/list-my-charity-contributions.use-case';
import { CharityContributionPageResponseDto } from '../dto/charity-contribution-page-response.dto';
import { CharityContributionResponseDto } from '../dto/charity-contribution-response.dto';
import { CharityContributionWithPaymentResponseDto } from '../dto/charity-contribution-with-payment-response.dto';
import { CreateCharityContributionDto } from '../dto/create-charity-contribution.dto';
import { toCharityContributionResponse } from '../to-charity-contribution-response';
import { toCharityPaymentResponse } from '../to-charity-payment-response';

/**
 * The customer’s Sahm Al-Khair contributions (CHR-API-1): buying shares with an intention and paying, and «صدقاتي والتوثيق». Behind the `charity` flag.
 */
@ApiTags(API_TAGS.customerCharity.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('charity')
@Controller('customer/charity/contributions')
export class CustomerCharityController {
  constructor(
    private readonly createContributionUseCase: CreateCharityContributionUseCase,
    private readonly listContributionsUseCase: ListMyCharityContributionsUseCase,
    private readonly getContributionUseCase: GetMyCharityContributionUseCase,
    @Inject(paymentsConfig.KEY) private readonly config: PaymentsConfig,
  ) {}

  @Post()
  @ApiOperation({
    operationId: 'customerCreateCharityContribution',
    summary: 'Buy charity shares',
    description:
      'Customer app, «النيّة والإهداء» → pay. Online (`mada`, `card`): holds the shares for 15 minutes while the payment runs; a declined or timed-out payment gives them back. `wallet`: takes shares x price from the balance in full and answers the contribution `paid` at once, with `payment` null; below the amount, WALLET_INSUFFICIENT and nothing is kept. The last shares are never sold twice: CHARITY_SHARES_UNAVAILABLE (`details.remainingShares`) when fewer remain than asked or the sacrifice is no longer open. A retry with the same `Idempotency-Key` answers the first result. Refused with FEATURE_DISABLED while the `charity` flag is off.',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'A UUID the app makes once per attempt and sends again on a retry of the same attempt: the same key and body answer the first success again, the same key with another body is IDEMPOTENCY_KEY_REUSED; a refusal is not kept. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.',
    schema: {
      type: 'string',
      format: 'uuid',
      example: '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90',
    },
  })
  @ApiCreatedResponse({
    type: CharityContributionWithPaymentResponseDto,
    description:
      'The contribution and its payment attempt; paid from the wallet, the contribution is `paid` and `payment` null.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.CHARITY_SHARES_UNAVAILABLE,
    ErrorCode.PAYMENT_IN_PROGRESS,
    ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE,
    ErrorCode.WALLET_INSUFFICIENT,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async createContribution(
    @CurrentUser() user: AuthenticatedUser,
    @IdempotencyKey() idempotencyKey: string,
    @Body() body: CreateCharityContributionDto,
  ): Promise<CharityContributionWithPaymentResponseDto> {
    this.assertWebReturnConfigured(body);
    const view = await this.createContributionUseCase.execute(
      {
        userId: user.userId,
        idempotencyKey,
        sacrificeId: body.sacrificeId,
        shares: body.shares,
        intention: body.intention,
        onBehalfOf: body.onBehalfOf ?? null,
        paymentMethod: body.paymentMethod,
        ...(body.channel !== undefined ? { channel: body.channel } : {}),
        ...(body.locale !== undefined ? { locale: body.locale } : {}),
      },
      body.locale ?? 'ar',
    );
    return {
      contribution: toCharityContributionResponse(view),
      payment:
        view.payment === null ? null : toCharityPaymentResponse(view.payment),
    };
  }

  private assertWebReturnConfigured(body: CreateCharityContributionDto): void {
    if (
      body.channel !== 'web' ||
      body.paymentMethod === 'cod' ||
      body.paymentMethod === 'wallet'
    )
      return;
    if (!this.config.webBaseUrl)
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE);
  }

  @Get()
  @ApiOperation({
    operationId: 'customerListCharityContributions',
    summary: 'My charity contributions',
    description:
      'Customer app, «صدقاتي والتوثيق»: newest first, each with its sacrifice and proof. Refused with FEATURE_DISABLED while the `charity` flag is off.',
  })
  @ApiOkResponse({
    type: CharityContributionPageResponseDto,
    description: 'One page of contributions.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async listContributions(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PageQueryDto,
  ): Promise<CharityContributionPageResponseDto> {
    const page = await this.listContributionsUseCase.execute(
      user.userId,
      toPageRequest(query),
    );
    return {
      items: page.items.map(toCharityContributionResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'customerGetCharityContribution',
    summary: 'A charity contribution',
    description:
      'Customer app, «تمت المساهمة» (poll after the payment page closes) and the contribution detail. NOT_FOUND for an unknown id or another customer’s. Refused with FEATURE_DISABLED while the `charity` flag is off.',
  })
  @ApiOkResponse({
    type: CharityContributionResponseDto,
    description: 'The contribution.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async getContribution(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<CharityContributionResponseDto> {
    return toCharityContributionResponse(
      await this.getContributionUseCase.execute(user.userId, params.id),
    );
  }
}
