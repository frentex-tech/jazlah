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
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { notImplemented } from '@common/errors/not-implemented';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { CodReportResponseDto } from '../dto/cod-report-response.dto';
import { FinanceEntriesQueryDto } from '../dto/finance-entries-query.dto';
import { FinanceRangeQueryDto } from '../dto/finance-range-query.dto';
import { FinanceSummaryResponseDto } from '../dto/finance-summary-response.dto';
import { LedgerEntryPageResponseDto } from '../dto/ledger-entry-page-response.dto';
import { ListPayoutsQueryDto } from '../dto/list-payouts-query.dto';
import { ListVendorBalancesQueryDto } from '../dto/list-vendor-balances-query.dto';
import { MarkPayoutPaidDto } from '../dto/mark-payout-paid.dto';
import { PayoutPageResponseDto } from '../dto/payout-page-response.dto';
import { PayoutResponseDto } from '../dto/payout-response.dto';
import { SalesReportQueryDto } from '../dto/sales-report-query.dto';
import { SalesReportResponseDto } from '../dto/sales-report-response.dto';
import { VatReportResponseDto } from '../dto/vat-report-response.dto';
import { VendorBalancePageResponseDto } from '../dto/vendor-balance-page-response.dto';

/**
 * The admin finance pages (FIN-API-1, FIN-API-2), behind the `finance` flag and the
 * `finance` permission: totals, vendor balances and ledgers, payouts, reports.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('finance')
@Controller('admin')
@RequirePermission('finance')
export class AdminFinanceController {
  @Get('finance/summary')
  @ApiTags(API_TAGS.adminFinance.name)
  @ApiOperation({
    operationId: 'adminGetFinanceSummary',
    summary: 'Finance totals of a range of days',
    description:
      'Admin dashboard, finance «الأرصدة» cards: the stores’ sales and Jazlah’s commission in the range against as many days before it, what is owed to active stores and what is on hold now. FEATURE_DISABLED while `features.finance` is off. Until FIN-API-1 lands: NOT_IMPLEMENTED.',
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
  getFinanceSummary(
    @Query() query: FinanceRangeQueryDto,
  ): Promise<FinanceSummaryResponseDto> {
    return notImplemented('FIN-API-1', query);
  }

  @Get('finance/balances')
  @ApiTags(API_TAGS.adminFinance.name)
  @ApiOperation({
    operationId: 'adminListVendorBalances',
    summary: 'Every store’s balance',
    description:
      'Admin dashboard, finance «الأرصدة» table: each store with a ledger, its sales and commission so far and its balance now, newest account first. FEATURE_DISABLED while `features.finance` is off. Until FIN-API-1 lands: NOT_IMPLEMENTED.',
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
  listVendorBalances(
    @Query() query: ListVendorBalancesQueryDto,
  ): Promise<VendorBalancePageResponseDto> {
    return notImplemented('FIN-API-1', query);
  }

  @Get('finance/vendors/:id/entries')
  @ApiTags(API_TAGS.adminFinance.name)
  @ApiOperation({
    operationId: 'adminListVendorLedgerEntries',
    summary: 'A store’s ledger',
    description:
      'Admin dashboard, a store’s ledger drill-down: its entries, newest first, optionally within Riyadh days. NOT_FOUND for an unknown store. FEATURE_DISABLED while `features.finance` is off. Until FIN-API-1 lands: NOT_IMPLEMENTED.',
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
  listVendorLedgerEntries(
    @Param() params: IdParamDto,
    @Query() query: FinanceEntriesQueryDto,
  ): Promise<LedgerEntryPageResponseDto> {
    return notImplemented('FIN-API-1', params, query);
  }

  @Get('payouts')
  @ApiTags(API_TAGS.adminFinance.name)
  @ApiOperation({
    operationId: 'adminListPayouts',
    summary: 'Weekly payouts',
    description:
      'Admin dashboard, finance «الدفعات»: payouts newest first, by status or store. FEATURE_DISABLED while `features.finance` is off. Until FIN-API-2 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: PayoutPageResponseDto,
    description: 'One page of payouts.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listPayouts(
    @Query() query: ListPayoutsQueryDto,
  ): Promise<PayoutPageResponseDto> {
    return notImplemented('FIN-API-2', query);
  }

  @Post('payouts/:id/mark-paid')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminFinance.name)
  @ApiOperation({
    operationId: 'adminMarkPayoutPaid',
    summary: 'Mark a payout transferred',
    description:
      'Admin dashboard, finance «الدفعات»: records the bank transfer of a scheduled payout and its entry in the store’s ledger, once (audited). PAYOUT_NOT_PAYABLE for a payout already paid or on hold; NOT_FOUND for an unknown payout. FEATURE_DISABLED while `features.finance` is off. Until FIN-API-2 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({ type: PayoutResponseDto, description: 'The payout, paid.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.PAYOUT_NOT_PAYABLE,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  markPayoutPaid(
    @Param() params: IdParamDto,
    @Body() body: MarkPayoutPaidDto,
  ): Promise<PayoutResponseDto> {
    return notImplemented('FIN-API-2', params, body);
  }

  @Get('reports/sales')
  @ApiTags(API_TAGS.adminFinance.name)
  @ApiOperation({
    operationId: 'adminGetSalesReport',
    summary: 'Sales report',
    description:
      'Admin dashboard, finance «التقارير المالية»: sales and commission of delivered or collected orders, per Riyadh day or per store. FEATURE_DISABLED while `features.finance` is off. Until FIN-API-2 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({ type: SalesReportResponseDto, description: 'The report.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  getSalesReport(
    @Query() query: SalesReportQueryDto,
  ): Promise<SalesReportResponseDto> {
    return notImplemented('FIN-API-2', query);
  }

  @Get('reports/vat')
  @ApiTags(API_TAGS.adminFinance.name)
  @ApiOperation({
    operationId: 'adminGetVatReport',
    summary: 'Output VAT report',
    description:
      'Admin dashboard, finance «التقارير المالية»: the output VAT of orders delivered or collected, per Riyadh day; the total is the sum of the orders’ VAT. FEATURE_DISABLED while `features.finance` is off. Until FIN-API-2 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({ type: VatReportResponseDto, description: 'The report.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  getVatReport(
    @Query() query: FinanceRangeQueryDto,
  ): Promise<VatReportResponseDto> {
    return notImplemented('FIN-API-2', query);
  }

  @Get('reports/cod')
  @ApiTags(API_TAGS.adminFinance.name)
  @ApiOperation({
    operationId: 'adminGetCodReport',
    summary: 'Cash-on-delivery report',
    description:
      'Admin dashboard, finance «التقارير المالية»: cash collected by couriers in the range and how much of it the delivery company has settled. FEATURE_DISABLED while `features.finance` is off. Until FIN-API-2 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({ type: CodReportResponseDto, description: 'The report.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  getCodReport(
    @Query() query: FinanceRangeQueryDto,
  ): Promise<CodReportResponseDto> {
    return notImplemented('FIN-API-2', query);
  }
}
