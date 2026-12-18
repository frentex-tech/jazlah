import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Put,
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
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { IdParamDto } from '@common/dto/id-param.dto';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { notImplemented } from '@common/errors/not-implemented';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { AdjustPointsDto } from '../dto/adjust-points.dto';
import { LoyaltySettingsResponseDto } from '../dto/loyalty-settings-response.dto';
import { LoyaltySummaryResponseDto } from '../dto/loyalty-summary-response.dto';
import { PointsResponseDto } from '../dto/points-response.dto';
import { PointsTransactionPageResponseDto } from '../dto/points-transaction-page-response.dto';
import { UpdateLoyaltySettingsDto } from '../dto/update-loyalty-settings.dto';

/**
 * Loyalty points as admins run them (LOY-API-1, FR-ADM-13): the rules, the programme summary, a customer’s points and audited adjustments. Every operation answers NOT_IMPLEMENTED (501) until its task lands; the shapes are the contract.
 */
@ApiTags(API_TAGS.adminLoyalty.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin')
export class AdminLoyaltyController {
  @Get('loyalty/settings')
  @ApiOperation({
    operationId: 'adminGetLoyaltySettings',
    summary: 'Loyalty rules',
    description:
      'Admin dashboard, «النقاط والمكافآت» settings. Readable while the `loyalty` flag is off, so the rules can be set before launch. Until LOY-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: LoyaltySettingsResponseDto,
    description: 'The rules.',
  })
  @ApiErrorResponses(
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  getSettings(): Promise<LoyaltySettingsResponseDto> {
    return notImplemented('LOY-API-1');
  }

  @Put('loyalty/settings')
  @ApiOperation({
    operationId: 'adminUpdateLoyaltySettings',
    summary: 'Change the loyalty rules',
    description:
      'Admin dashboard, «النقاط والمكافآت» settings. Applies from now on; recorded in the audit log. Allowed while the `loyalty` flag is off. Until LOY-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: LoyaltySettingsResponseDto,
    description: 'The rules as saved.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  updateSettings(
    @Body() body: UpdateLoyaltySettingsDto,
  ): Promise<LoyaltySettingsResponseDto> {
    return notImplemented('LOY-API-1', body);
  }

  @Get('loyalty/summary')
  @ApiOperation({
    operationId: 'adminGetLoyaltySummary',
    summary: 'Loyalty programme at a glance',
    description:
      'Admin dashboard, «النقاط والمكافآت»: points issued, redeemed, expired and outstanding. Until LOY-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: LoyaltySummaryResponseDto,
    description: 'The totals.',
  })
  @ApiErrorResponses(
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  getSummary(): Promise<LoyaltySummaryResponseDto> {
    return notImplemented('LOY-API-1');
  }

  @Get('customers/:id/points')
  @ApiOperation({
    operationId: 'adminGetCustomerPoints',
    summary: 'A customer’s points',
    description:
      'Admin dashboard, customer screen. NOT_FOUND for an unknown customer. Until LOY-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: PointsResponseDto,
    description: 'The balance and the rules.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  getCustomerPoints(@Param() params: IdParamDto): Promise<PointsResponseDto> {
    return notImplemented('LOY-API-1', params);
  }

  @Get('customers/:id/points/transactions')
  @ApiOperation({
    operationId: 'adminListCustomerPointsTransactions',
    summary: 'A customer’s points history',
    description:
      'Admin dashboard, customer screen: newest first. NOT_FOUND for an unknown customer. Until LOY-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: PointsTransactionPageResponseDto,
    description: 'One page of movements.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listCustomerPointsTransactions(
    @Param() params: IdParamDto,
    @Query() query: PageQueryDto,
  ): Promise<PointsTransactionPageResponseDto> {
    return notImplemented('LOY-API-1', params, query);
  }

  @Post('customers/:id/points/adjustments')
  @ApiOperation({
    operationId: 'adminAdjustCustomerPoints',
    summary: 'Credit or debit a customer’s points',
    description:
      'Admin dashboard, customer screen. A retry with the same `Idempotency-Key` answers the first result and moves nothing. Recorded in the points ledger and the audit log with the reason. POINTS_INSUFFICIENT (`details.balancePoints`) for a debit beyond the balance; NOT_FOUND for an unknown customer. Until LOY-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'A UUID the dashboard makes once per attempt and sends again on a retry of the same attempt: the same key answers the first success again (the body is not compared); a refusal is not kept. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.',
    schema: {
      type: 'string',
      format: 'uuid',
      example: '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90',
    },
  })
  @ApiCreatedResponse({
    type: PointsResponseDto,
    description: 'The balance after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.POINTS_INSUFFICIENT,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  adjustCustomerPoints(
    @Param() params: IdParamDto,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() body: AdjustPointsDto,
  ): Promise<PointsResponseDto> {
    return notImplemented('LOY-API-1', params, idempotencyKey, body);
  }
}
