import {
  Body,
  Controller,
  Get,
  Headers,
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
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CUSTOMER_AUTH_ERRORS } from '@common/decorators/customer-auth-errors.constants';
import { IdParamDto } from '@common/dto/id-param.dto';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { notImplemented } from '@common/errors/not-implemented';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { CharityContributionPageResponseDto } from '../dto/charity-contribution-page-response.dto';
import { CharityContributionResponseDto } from '../dto/charity-contribution-response.dto';
import { CharityContributionWithPaymentResponseDto } from '../dto/charity-contribution-with-payment-response.dto';
import { CreateCharityContributionDto } from '../dto/create-charity-contribution.dto';

/**
 * The customer’s Sahm Al-Khair contributions (CHR-API-1): buying shares with an intention and paying, and «صدقاتي والتوثيق». Every operation answers NOT_IMPLEMENTED (501) until its task lands; the shapes are the contract.
 */
@ApiTags(API_TAGS.customerCharity.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('charity')
@Controller('customer/charity/contributions')
export class CustomerCharityController {
  @Post()
  @ApiOperation({
    operationId: 'customerCreateCharityContribution',
    summary: 'Buy charity shares',
    description:
      'Customer app, «النيّة والإهداء» → pay. Holds the shares for 15 minutes while the payment runs; a declined or timed-out payment gives them back. The last shares are never sold twice: CHARITY_SHARES_UNAVAILABLE (`details.remainingShares`) when fewer remain than asked or the sacrifice is no longer open. A retry with the same `Idempotency-Key` answers the first result. Refused with FEATURE_DISABLED while the `charity` flag is off. Until CHR-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'A UUID the app makes once per attempt and sends again on a retry of the same attempt: the same key answers the first success again (the body is not compared); a refusal is not kept. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.',
    schema: {
      type: 'string',
      format: 'uuid',
      example: '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90',
    },
  })
  @ApiCreatedResponse({
    type: CharityContributionWithPaymentResponseDto,
    description: 'The contribution and its payment attempt.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.CHARITY_SHARES_UNAVAILABLE,
    ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE,
    ErrorCode.WALLET_INSUFFICIENT,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  createContribution(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() body: CreateCharityContributionDto,
  ): Promise<CharityContributionWithPaymentResponseDto> {
    return notImplemented('CHR-API-1', idempotencyKey, body);
  }

  @Get()
  @ApiOperation({
    operationId: 'customerListCharityContributions',
    summary: 'My charity contributions',
    description:
      'Customer app, «صدقاتي والتوثيق»: newest first, each with its sacrifice and proof. Refused with FEATURE_DISABLED while the `charity` flag is off. Until CHR-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: CharityContributionPageResponseDto,
    description: 'One page of contributions.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  listContributions(
    @Query() query: PageQueryDto,
  ): Promise<CharityContributionPageResponseDto> {
    return notImplemented('CHR-API-1', query);
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'customerGetCharityContribution',
    summary: 'A charity contribution',
    description:
      'Customer app, «تمت المساهمة» (poll after the payment page closes) and the contribution detail. NOT_FOUND for an unknown id or another customer’s. Refused with FEATURE_DISABLED while the `charity` flag is off. Until CHR-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: CharityContributionResponseDto,
    description: 'The contribution.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  getContribution(
    @Param() params: IdParamDto,
  ): Promise<CharityContributionResponseDto> {
    return notImplemented('CHR-API-1', params);
  }
}
