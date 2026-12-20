import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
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
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { IdempotencyKey } from '@common/decorators/idempotency-key.decorator';
import { toPageRequest } from '@common/pagination/to-page-request';
import { AdjustPointsUseCase } from '../../application/adjust-points.use-case';
import { GetCustomerPointsUseCase } from '../../application/get-customer-points.use-case';
import { GetLoyaltySettingsUseCase } from '../../application/get-loyalty-settings.use-case';
import { GetLoyaltySummaryUseCase } from '../../application/get-loyalty-summary.use-case';
import { ListCustomerPointsTransactionsUseCase } from '../../application/list-customer-points-transactions.use-case';
import { UpdateLoyaltySettingsUseCase } from '../../application/update-loyalty-settings.use-case';
import { UpdateLoyaltyTiersUseCase } from '../../application/update-loyalty-tiers.use-case';
import { toPointsResponse } from '../to-points-response';
import { toPointsTransactionPageResponse } from '../to-points-transaction-page-response';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { AdjustPointsDto } from '../dto/adjust-points.dto';
import { LoyaltySettingsResponseDto } from '../dto/loyalty-settings-response.dto';
import { LoyaltyTiersResponseDto } from '../dto/loyalty-tiers-response.dto';
import { LoyaltySummaryResponseDto } from '../dto/loyalty-summary-response.dto';
import { PointsResponseDto } from '../dto/points-response.dto';
import { PointsTransactionPageResponseDto } from '../dto/points-transaction-page-response.dto';
import { UpdateLoyaltySettingsDto } from '../dto/update-loyalty-settings.dto';
import { UpdateLoyaltyTiersDto } from '../dto/update-loyalty-tiers.dto';
import { toLoyaltySettingsResponse } from '../to-loyalty-settings-response';

/**
 * Loyalty points as admins run them (LOY-API-1, FR-ADM-13): the rules, the tier thresholds, the programme summary, a customer’s points and audited adjustments.
 */
@ApiTags(API_TAGS.adminLoyalty.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin')
@RequirePermission('loyalty')
export class AdminLoyaltyController {
  constructor(
    private readonly getSettingsUseCase: GetLoyaltySettingsUseCase,
    private readonly updateSettingsUseCase: UpdateLoyaltySettingsUseCase,
    private readonly updateTiersUseCase: UpdateLoyaltyTiersUseCase,
    private readonly getSummaryUseCase: GetLoyaltySummaryUseCase,
    private readonly getCustomerPointsUseCase: GetCustomerPointsUseCase,
    private readonly listCustomerPointsTransactionsUseCase: ListCustomerPointsTransactionsUseCase,
    private readonly adjustPointsUseCase: AdjustPointsUseCase,
  ) {}

  @Get('loyalty/settings')
  @ApiOperation({
    operationId: 'adminGetLoyaltySettings',
    summary: 'Loyalty rules',
    description:
      'Admin dashboard, «النقاط والمكافآت» settings. Readable while the `loyalty` flag is off, so the rules can be set before launch.',
  })
  @ApiOkResponse({
    type: LoyaltySettingsResponseDto,
    description: 'The rules.',
  })
  @ApiErrorResponses(ErrorCode.SERVICE_UNAVAILABLE, ...ADMIN_AUTH_ERRORS)
  async getSettings(): Promise<LoyaltySettingsResponseDto> {
    return toLoyaltySettingsResponse(await this.getSettingsUseCase.execute());
  }

  @Put('loyalty/settings')
  @ApiOperation({
    operationId: 'adminUpdateLoyaltySettings',
    summary: 'Change the loyalty rules',
    description:
      'Admin dashboard, «النقاط والمكافآت» settings. Applies from now on; recorded in the audit log. Allowed while the `loyalty` flag is off.',
  })
  @ApiOkResponse({
    type: LoyaltySettingsResponseDto,
    description: 'The rules as saved.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async updateSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UpdateLoyaltySettingsDto,
  ): Promise<LoyaltySettingsResponseDto> {
    return toLoyaltySettingsResponse(
      await this.updateSettingsUseCase.execute(user.userId, { ...body }),
    );
  }

  @Get('loyalty/tiers')
  @ApiOperation({
    operationId: 'adminGetLoyaltyTiers',
    summary: 'Loyalty tier thresholds',
    description:
      'Admin dashboard: the points earned in the last 12 months that reach gold and platinum (silver needs none). Readable while the `loyalty` flag is off.',
  })
  @ApiOkResponse({
    type: LoyaltyTiersResponseDto,
    description: 'The thresholds.',
  })
  @ApiErrorResponses(ErrorCode.SERVICE_UNAVAILABLE, ...ADMIN_AUTH_ERRORS)
  async getTiers(): Promise<LoyaltyTiersResponseDto> {
    const settings = await this.getSettingsUseCase.execute();
    return {
      goldTierPoints: settings.goldTierPoints,
      platinumTierPoints: settings.platinumTierPoints,
    };
  }

  @Put('loyalty/tiers')
  @ApiOperation({
    operationId: 'adminUpdateLoyaltyTiers',
    summary: 'Change the loyalty tier thresholds',
    description:
      'Admin dashboard: platinum above gold (VALIDATION_FAILED `aboveGold` otherwise). Every customer’s tier follows from the next read; recorded in the audit log. Allowed while the `loyalty` flag is off.',
  })
  @ApiOkResponse({
    type: LoyaltyTiersResponseDto,
    description: 'The thresholds as saved.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  updateTiers(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UpdateLoyaltyTiersDto,
  ): Promise<LoyaltyTiersResponseDto> {
    return this.updateTiersUseCase.execute(user.userId, {
      goldTierPoints: body.goldTierPoints,
      platinumTierPoints: body.platinumTierPoints,
    });
  }

  @Get('loyalty/summary')
  @ApiOperation({
    operationId: 'adminGetLoyaltySummary',
    summary: 'Loyalty programme at a glance',
    description:
      'Admin dashboard, «النقاط والمكافآت»: points issued, redeemed, expired and outstanding.',
  })
  @ApiOkResponse({
    type: LoyaltySummaryResponseDto,
    description: 'The totals.',
  })
  @ApiErrorResponses(ErrorCode.SERVICE_UNAVAILABLE, ...ADMIN_AUTH_ERRORS)
  getSummary(): Promise<LoyaltySummaryResponseDto> {
    return this.getSummaryUseCase.execute();
  }

  @Get('customers/:id/points')
  @ApiOperation({
    operationId: 'adminGetCustomerPoints',
    summary: 'A customer’s points',
    description:
      'Admin dashboard, customer screen. NOT_FOUND for an unknown customer.',
  })
  @ApiOkResponse({
    type: PointsResponseDto,
    description: 'The balance and the rules.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async getCustomerPoints(
    @Param() params: IdParamDto,
  ): Promise<PointsResponseDto> {
    return toPointsResponse(
      await this.getCustomerPointsUseCase.execute(params.id),
    );
  }

  @Get('customers/:id/points/transactions')
  @ApiOperation({
    operationId: 'adminListCustomerPointsTransactions',
    summary: 'A customer’s points history',
    description:
      'Admin dashboard, customer screen: newest first. NOT_FOUND for an unknown customer.',
  })
  @ApiOkResponse({
    type: PointsTransactionPageResponseDto,
    description: 'One page of movements.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async listCustomerPointsTransactions(
    @Param() params: IdParamDto,
    @Query() query: PageQueryDto,
  ): Promise<PointsTransactionPageResponseDto> {
    return toPointsTransactionPageResponse(
      await this.listCustomerPointsTransactionsUseCase.execute(
        params.id,
        toPageRequest(query),
      ),
    );
  }

  @Post('customers/:id/points/adjustments')
  @ApiOperation({
    operationId: 'adminAdjustCustomerPoints',
    summary: 'Credit or debit a customer’s points',
    description:
      'Admin dashboard, customer screen. A retry with the same `Idempotency-Key` answers the first result and moves nothing. Recorded in the points ledger and the audit log with the reason. POINTS_INSUFFICIENT (`details.balancePoints`) for a debit beyond the balance; NOT_FOUND for an unknown customer.',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'A UUID the dashboard makes once per attempt and sends again on a retry of the same attempt: the same key and body answer the first success again, the same key with another body is IDEMPOTENCY_KEY_REUSED; a refusal is not kept. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.',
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
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async adjustCustomerPoints(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IdempotencyKey() idempotencyKey: string,
    @Body() body: AdjustPointsDto,
  ): Promise<PointsResponseDto> {
    return toPointsResponse(
      await this.adjustPointsUseCase.execute({
        actorId: user.userId,
        userId: params.id,
        idempotencyKey,
        type: body.type,
        points: body.points,
        reason: body.reason,
      }),
    );
  }
}
