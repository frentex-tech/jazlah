import {
  Body,
  Controller,
  Get,
  HttpCode,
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
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { IdempotencyKey } from '@common/decorators/idempotency-key.decorator';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { CreateVendorLedgerAdjustmentUseCase } from '../../application/create-vendor-ledger-adjustment.use-case';
import { GetFinanceSettingsUseCase } from '../../application/get-finance-settings.use-case';
import { GetFinanceSummaryUseCase } from '../../application/get-finance-summary.use-case';
import { ListLedgerEntriesUseCase } from '../../application/list-ledger-entries.use-case';
import { ListVendorBalancesUseCase } from '../../application/list-vendor-balances.use-case';
import { GetCodReportUseCase } from '../../application/get-cod-report.use-case';
import { GetSalesReportUseCase } from '../../application/get-sales-report.use-case';
import { GetVatReportUseCase } from '../../application/get-vat-report.use-case';
import { ListPayoutsUseCase } from '../../application/list-payouts.use-case';
import { MarkPayoutPaidUseCase } from '../../application/mark-payout-paid.use-case';
import { ReadPayoutsUseCase } from '../../application/read-payouts.use-case';
import { UpdateFinanceSettingsUseCase } from '../../application/update-finance-settings.use-case';
import { CodReportResponseDto } from '../dto/cod-report-response.dto';
import { ExportFinanceRangeQueryDto } from '../dto/export-finance-range-query.dto';
import { ExportPayoutsQueryDto } from '../dto/export-payouts-query.dto';
import { ExportSalesReportQueryDto } from '../dto/export-sales-report-query.dto';
import { FinanceExportResponseDto } from '../dto/finance-export-response.dto';
import { ListPayoutsQueryDto } from '../dto/list-payouts-query.dto';
import { MarkPayoutPaidDto } from '../dto/mark-payout-paid.dto';
import { PayoutPageResponseDto } from '../dto/payout-page-response.dto';
import { PayoutResponseDto } from '../dto/payout-response.dto';
import { SalesReportQueryDto } from '../dto/sales-report-query.dto';
import { SalesReportResponseDto } from '../dto/sales-report-response.dto';
import { VatReportResponseDto } from '../dto/vat-report-response.dto';
import { FinanceEntriesQueryDto } from '../dto/finance-entries-query.dto';
import { FinanceRangeQueryDto } from '../dto/finance-range-query.dto';
import { FinanceSettingsResponseDto } from '../dto/finance-settings-response.dto';
import { FinanceSummaryResponseDto } from '../dto/finance-summary-response.dto';
import { CreateVendorAdjustmentDto } from '../dto/create-vendor-adjustment.dto';
import { LedgerEntryResponseDto } from '../dto/ledger-entry-response.dto';
import { LedgerEntryPageResponseDto } from '../dto/ledger-entry-page-response.dto';
import { ListVendorBalancesQueryDto } from '../dto/list-vendor-balances-query.dto';
import { UpdateFinanceSettingsDto } from '../dto/update-finance-settings.dto';
import { VendorBalancePageResponseDto } from '../dto/vendor-balance-page-response.dto';
import { toFinanceSummaryResponse } from '../to-finance-summary-response';
import { toLedgerEntryResponse } from '../to-ledger-entry-response';
import { toPayoutResponse } from '../to-payout-response';
import { toPayoutsCsv } from '../to-payouts-csv';
import { toSalesReportCsv } from '../to-sales-report-csv';
import { toSalesReportResponse } from '../to-sales-report-response';
import { toVatReportCsv } from '../to-vat-report-csv';
import { toVatReportResponse } from '../to-vat-report-response';
import { toVendorBalanceResponse } from '../to-vendor-balance-response';

/**
 * The admin finance pages (FIN-API-1, FIN-API-2), under the `finance` permission: totals,
 * the stores' balances and ledgers, payouts and reports behind the `finance` flag, and the finance settings,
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
    private readonly listPayoutsUseCase: ListPayoutsUseCase,
    private readonly markPaidUseCase: MarkPayoutPaidUseCase,
    private readonly readPayoutsUseCase: ReadPayoutsUseCase,
    private readonly salesReportUseCase: GetSalesReportUseCase,
    private readonly vatReportUseCase: GetVatReportUseCase,
    private readonly codReportUseCase: GetCodReportUseCase,
    private readonly adjustLedgerUseCase: CreateVendorLedgerAdjustmentUseCase,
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

  @Post('finance/vendors/:id/adjustments')
  @RequireFeature('finance')
  @ApiOperation({
    operationId: 'adminCreateVendorLedgerAdjustment',
    summary: 'Post a manual credit or debit adjustment to a store ledger',
    description:
      'Admin dashboard, store ledger: adds an audited adjustment entry (credit or debit) with a required reason and Idempotency-Key. Included in the store statement and weekly payouts. FEATURE_DISABLED while `features.finance` is off.',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'A UUID made once per attempt and reused on retry: same key and body return the first entry without duplicating; a different body returns IDEMPOTENCY_KEY_REUSED.',
    schema: {
      type: 'string',
      format: 'uuid',
      example: '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90',
    },
  })
  @ApiCreatedResponse({
    type: LedgerEntryResponseDto,
    description: 'The created ledger entry.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async createVendorLedgerAdjustment(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IdempotencyKey() idempotencyKey: string,
    @Body() body: CreateVendorAdjustmentDto,
  ): Promise<LedgerEntryResponseDto> {
    const entry = await this.adjustLedgerUseCase.execute({
      vendorId: params.id,
      type: body.type,
      amount: Money.of(body.amountHalalas),
      reason: body.reason,
      actorId: user.userId,
      idempotencyKey,
    });
    return toLedgerEntryResponse({ ...entry, settled: false });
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

  @Get('payouts')
  @RequireFeature('finance')
  @ApiOperation({
    operationId: 'adminListPayouts',
    summary: 'Weekly payouts',
    description:
      'Admin dashboard, finance «التحويلات» table: payouts newest first, optionally by status, store, or the Riyadh days their period ends in. Scheduled on the payout day for each store with a positive balance as at the end of the week before (entries from the payout day on wait for next week); on hold while the store is suspended. A payout not paid yet follows the balance: when a refund leaves less than it, the hourly run lowers it (or removes it when nothing is left), audited as `finance.payout.capped`. FEATURE_DISABLED while `features.finance` is off.',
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
  async listPayouts(
    @Query() query: ListPayoutsQueryDto,
  ): Promise<PayoutPageResponseDto> {
    const page = await this.listPayoutsUseCase.execute(
      {
        status: query.status ?? null,
        vendorId: query.vendorId ?? null,
        from: null,
        to: null,
      },
      toPageRequest(query),
    );
    return {
      items: page.items.map(toPayoutResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('payouts/export')
  @RequireFeature('finance')
  @ApiOperation({
    operationId: 'adminExportPayouts',
    summary: 'Export payouts as CSV',
    description:
      "Admin dashboard, finance «التحويلات» «تصدير»: the payouts whose period ends in the Riyadh days (at most 31, both included), optionally by status or store, oldest period first, with the store’s name in `lang` and Riyadh times, as CSV text to save: UTF-8 with a BOM (Excel shows Arabic), a header row and words in `lang` (Arabic by default), amounts in SAR with 2 decimals, CRLF line ends; a cell starting with `=`, `+`, `-` or `@` is prefixed with `'` unless it is a plain number. FEATURE_DISABLED while `features.finance` is off.",
  })
  @ApiOkResponse({ type: FinanceExportResponseDto, description: 'The file.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async exportPayouts(
    @Query() query: ExportPayoutsQueryDto,
  ): Promise<FinanceExportResponseDto> {
    const payouts = await this.readPayoutsUseCase.execute({
      status: query.status ?? null,
      vendorId: query.vendorId ?? null,
      from: query.from,
      to: query.to,
    });
    return {
      fileName: `jazlah-payouts-${query.from}-${query.to}.csv`,
      content: toPayoutsCsv(payouts.map(toPayoutResponse), query.lang),
    };
  }

  @Post('payouts/:id/mark-paid')
  @HttpCode(200)
  @RequireFeature('finance')
  @ApiOperation({
    operationId: 'adminMarkPayoutPaid',
    summary: 'Record a payout’s bank transfer',
    description:
      'Admin dashboard, «تأكيد التحويل»: records the transfer reference and time, writes the payout to the store’s ledger (its entries up to then become settled) and the audit log. The amount paid is the payout capped to the store’s balance now (oldest unpaid payout first; audited as `finance.payout.capped` when lowered). PAYOUT_NOT_PAYABLE unless the payout is scheduled (paid or on hold; `details.status`), or when the balance no longer covers any of it (`details.reason: balance`). NOT_FOUND for an unknown payout. FEATURE_DISABLED while `features.finance` is off.',
  })
  @ApiOkResponse({ type: PayoutResponseDto, description: 'The paid payout.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.PAYOUT_NOT_PAYABLE,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async markPayoutPaid(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: MarkPayoutPaidDto,
  ): Promise<PayoutResponseDto> {
    return toPayoutResponse(
      await this.markPaidUseCase.execute(params.id, {
        transferRef: body.transferRef,
        paidAt: new Date(body.paidAt),
        paidById: user.userId,
      }),
    );
  }

  @Get('reports/sales')
  @RequireFeature('finance')
  @ApiOperation({
    operationId: 'adminGetSalesReport',
    summary: 'Sales report',
    description:
      'Admin dashboard, «التقارير» sales: the stores’ sales without VAT net of refunds, and Jazlah’s commission, one row per Riyadh day (every day of the range) or per store (most sales first), with the total. The platform’s own store is not in it. FEATURE_DISABLED while `features.finance` is off.',
  })
  @ApiOkResponse({
    type: SalesReportResponseDto,
    description: 'The report.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async getSalesReport(
    @Query() query: SalesReportQueryDto,
  ): Promise<SalesReportResponseDto> {
    return toSalesReportResponse(
      await this.salesReportUseCase.execute(
        query.from,
        query.to,
        query.groupBy,
      ),
    );
  }

  @Get('reports/vat')
  @RequireFeature('finance')
  @ApiOperation({
    operationId: 'adminGetVatReport',
    summary: 'Output VAT summary',
    description:
      'Admin dashboard, «التقارير» VAT: orders delivered or collected each Riyadh day of the range, their totals with VAT and the VAT in them, the refunds made that day of orders delivered or collected with the VAT they give back, the net VAT, and the range’s totals. A summary only: no e-invoices. FEATURE_DISABLED while `features.finance` is off.',
  })
  @ApiOkResponse({ type: VatReportResponseDto, description: 'The report.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async getVatReport(
    @Query() query: FinanceRangeQueryDto,
  ): Promise<VatReportResponseDto> {
    return toVatReportResponse(
      await this.vatReportUseCase.execute(query.from, query.to),
    );
  }

  @Get('reports/sales/export')
  @RequireFeature('finance')
  @ApiOperation({
    operationId: 'adminExportSalesReport',
    summary: 'Export the sales report as CSV',
    description:
      "Admin dashboard, «التقارير» sales «تصدير»: the sales report of the Riyadh days (at most 31, both included) as `GET reports/sales` gives it, a row per day or store, then the total row, as CSV text to save: UTF-8 with a BOM (Excel shows Arabic), a header row and words in `lang` (Arabic by default), amounts in SAR with 2 decimals, CRLF line ends; a cell starting with `=`, `+`, `-` or `@` is prefixed with `'` unless it is a plain number. FEATURE_DISABLED while `features.finance` is off.",
  })
  @ApiOkResponse({ type: FinanceExportResponseDto, description: 'The file.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async exportSalesReport(
    @Query() query: ExportSalesReportQueryDto,
  ): Promise<FinanceExportResponseDto> {
    const report = await this.salesReportUseCase.execute(
      query.from,
      query.to,
      query.groupBy,
    );
    return {
      fileName: `jazlah-sales-${query.groupBy}-${query.from}-${query.to}.csv`,
      content: toSalesReportCsv(toSalesReportResponse(report), query.lang),
    };
  }

  @Get('reports/vat/export')
  @RequireFeature('finance')
  @ApiOperation({
    operationId: 'adminExportVatReport',
    summary: 'Export the output VAT report as CSV',
    description:
      "Admin dashboard, «التقارير» VAT «تصدير»: the output VAT of the Riyadh days (at most 31, both included) as `GET reports/vat` gives it (refunds and net VAT included), a row per day, then the total row, as CSV text to save: UTF-8 with a BOM (Excel shows Arabic), a header row and words in `lang` (Arabic by default), amounts in SAR with 2 decimals, CRLF line ends; a cell starting with `=`, `+`, `-` or `@` is prefixed with `'` unless it is a plain number. FEATURE_DISABLED while `features.finance` is off.",
  })
  @ApiOkResponse({ type: FinanceExportResponseDto, description: 'The file.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async exportVatReport(
    @Query() query: ExportFinanceRangeQueryDto,
  ): Promise<FinanceExportResponseDto> {
    const report = await this.vatReportUseCase.execute(query.from, query.to);
    return {
      fileName: `jazlah-vat-${query.from}-${query.to}.csv`,
      content: toVatReportCsv(toVatReportResponse(report), query.lang),
    };
  }

  @Get('reports/cod')
  @RequireFeature('finance')
  @ApiOperation({
    operationId: 'adminGetCodReport',
    summary: 'Cash on delivery report',
    description:
      'Admin dashboard, «التقارير» cash on delivery: cash couriers collected in the Riyadh days of the range, the part the delivery company has settled, and what is still pending. FEATURE_DISABLED while `features.finance` is off.',
  })
  @ApiOkResponse({ type: CodReportResponseDto, description: 'The report.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async getCodReport(
    @Query() query: FinanceRangeQueryDto,
  ): Promise<CodReportResponseDto> {
    const cod = await this.codReportUseCase.execute(query.from, query.to);
    return {
      shipments: cod.shipments,
      collectedHalalas: cod.collected.halalas,
      settledHalalas: cod.settled.halalas,
      pendingHalalas: cod.collected.subtract(cod.settled).halalas,
    };
  }
}
