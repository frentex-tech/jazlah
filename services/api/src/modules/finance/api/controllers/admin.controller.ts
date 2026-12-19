import { Body, Controller, Get, Param, Put, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { GetFinanceSettingsUseCase } from '../../application/get-finance-settings.use-case';
import { GetFinanceSummaryUseCase } from '../../application/get-finance-summary.use-case';
import { ListLedgerEntriesUseCase } from '../../application/list-ledger-entries.use-case';
import { ListVendorBalancesUseCase } from '../../application/list-vendor-balances.use-case';
import { UpdateFinanceSettingsUseCase } from '../../application/update-finance-settings.use-case';
import { FinanceEntriesQueryDto } from '../dto/finance-entries-query.dto';
import { FinanceRangeQueryDto } from '../dto/finance-range-query.dto';
import { FinanceSettingsResponseDto } from '../dto/finance-settings-response.dto';
import { FinanceSummaryResponseDto } from '../dto/finance-summary-response.dto';
import { LedgerEntryPageResponseDto } from '../dto/ledger-entry-page-response.dto';
import { ListVendorBalancesQueryDto } from '../dto/list-vendor-balances-query.dto';
import { UpdateFinanceSettingsDto } from '../dto/update-finance-settings.dto';
import { VendorBalancePageResponseDto } from '../dto/vendor-balance-page-response.dto';
import { toFinanceSummaryResponse } from '../to-finance-summary-response';
import { toLedgerEntryResponse } from '../to-ledger-entry-response';
import { toVendorBalanceResponse } from '../to-vendor-balance-response';

/**
 * The admin finance pages (FIN-API-1), under the `finance` permission: totals, the
 * stores' balances and ledgers behind the `finance` flag, and the finance settings,
 * readable and editable while the flag is off so they can be set before launch.
 */
@ApiTags(API_TAGS.adminFinance.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin')
@RequirePermission('finance')
export class AdminFinanceController {
  constructor(
    private readonly getSummaryUseCase: GetFinanceSummaryUseCase,
    private readonly listBalancesUseCase: ListVendorBalancesUseCase,
    private readonly listEntriesUseCase: ListLedgerEntriesUseCase,
    private readonly getSettingsUseCase: GetFinanceSettingsUseCase,
    private readonly updateSettingsUseCase: UpdateFinanceSettingsUseCase,
  ) {}

  @Get('finance/summary')
  @RequireFeature('finance')
  @ApiOperation({
    operationId: 'adminGetFinanceSummary',
    summary: 'Finance totals of a range of days',
    description:
      'Admin dashboard, finance «الأرصدة» cards: the stores’ sales and Jazlah’s commission in the range against as many days before it, what is owed to active stores and what is on hold now. FEATURE_DISABLED while `features.finance` is off.',
  })
  @ApiOkResponse({
    type: FinanceSummaryResponseDto,
    description: 'The totals.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async getFinanceSummary(
    @Query() query: FinanceRangeQueryDto,
  ): Promise<FinanceSummaryResponseDto> {
    return toFinanceSummaryResponse(
      await this.getSummaryUseCase.execute(query.from, query.to),
    );
  }

  @Get('finance/balances')
  @RequireFeature('finance')
  @ApiOperation({
    operationId: 'adminListVendorBalances',
    summary: 'Every store’s balance',
    description:
      'Admin dashboard, finance «الأرصدة» table: each store with a ledger, its sales and commission so far and its balance now, newest account first. FEATURE_DISABLED while `features.finance` is off.',
  })
  @ApiOkResponse({
    type: VendorBalancePageResponseDto,
    description: 'One page of balances.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async listVendorBalances(
    @Query() query: ListVendorBalancesQueryDto,
  ): Promise<VendorBalancePageResponseDto> {
    const page = await this.listBalancesUseCase.execute(
      query.status ?? null,
      toPageRequest(query),
    );
    return {
      items: page.items.map(toVendorBalanceResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('finance/vendors/:id/entries')
  @RequireFeature('finance')
  @ApiOperation({
    operationId: 'adminListVendorLedgerEntries',
    summary: 'A store’s ledger',
    description:
      'Admin dashboard, a store’s ledger drill-down: its entries, newest first, optionally within Riyadh days. NOT_FOUND for an unknown store. FEATURE_DISABLED while `features.finance` is off.',
  })
  @ApiOkResponse({
    type: LedgerEntryPageResponseDto,
    description: 'One page of entries.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async listVendorLedgerEntries(
    @Param() params: IdParamDto,
    @Query() query: FinanceEntriesQueryDto,
  ): Promise<LedgerEntryPageResponseDto> {
    const page = await this.listEntriesUseCase.execute(
      { vendorId: params.id, from: query.from ?? null, to: query.to ?? null },
      toPageRequest(query),
    );
    return {
      items: page.items.map(toLedgerEntryResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('finance/settings')
  @ApiOperation({
    operationId: 'adminGetFinanceSettings',
    summary: 'Finance settings',
    description:
      'Admin dashboard, finance settings: the commission proposed for new stores and the payout day. Readable while the `finance` flag is off, so they can be set before launch.',
  })
  @ApiOkResponse({
    type: FinanceSettingsResponseDto,
    description: 'The settings.',
  })
  @ApiErrorResponses(ErrorCode.SERVICE_UNAVAILABLE, ...ADMIN_AUTH_ERRORS)
  async getFinanceSettings(): Promise<FinanceSettingsResponseDto> {
    return { ...(await this.getSettingsUseCase.execute()) };
  }

  @Put('finance/settings')
  @ApiOperation({
    operationId: 'adminUpdateFinanceSettings',
    summary: 'Change the finance settings',
    description:
      'Admin dashboard, finance settings: replaces both; recorded in the audit log. Stores already approved keep their commission. Allowed while the `finance` flag is off.',
  })
  @ApiOkResponse({
    type: FinanceSettingsResponseDto,
    description: 'The settings as saved.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async updateFinanceSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UpdateFinanceSettingsDto,
  ): Promise<FinanceSettingsResponseDto> {
    return {
      ...(await this.updateSettingsUseCase.execute(user.userId, {
        defaultCommissionBasisPoints: body.defaultCommissionBasisPoints,
        payoutDay: body.payoutDay,
      })),
    };
  }
}
