import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { organisationOf } from '@common/auth/organisation-of';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { VENDOR_AUTH_ERRORS } from '@common/decorators/vendor-auth-errors.constants';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { GetVendorEarningsUseCase } from '../../application/get-vendor-earnings.use-case';
import { ListLedgerEntriesUseCase } from '../../application/list-ledger-entries.use-case';
import { ListPayoutsUseCase } from '../../application/list-payouts.use-case';
import { ReadLedgerEntriesUseCase } from '../../application/read-ledger-entries.use-case';
import { ExportFinanceRangeQueryDto } from '../dto/export-finance-range-query.dto';
import { FinanceExportResponseDto } from '../dto/finance-export-response.dto';
import { toLedgerEntriesCsv } from '../to-ledger-entries-csv';
import { FinanceEntriesQueryDto } from '../dto/finance-entries-query.dto';
import { FinanceRangeQueryDto } from '../dto/finance-range-query.dto';
import { LedgerEntryPageResponseDto } from '../dto/ledger-entry-page-response.dto';
import { PayoutPageResponseDto } from '../dto/payout-page-response.dto';
import { VendorEarningsResponseDto } from '../dto/vendor-earnings-response.dto';
import { toLedgerEntryResponse } from '../to-ledger-entry-response';
import { toPayoutResponse } from '../to-payout-response';
import { toVendorEarningsResponse } from '../to-vendor-earnings-response';

/** The vendor's earnings, ledger and payouts (FIN-API-1, FIN-API-2), behind the `finance` flag. */
@ApiTags(API_TAGS.vendorEarnings.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('finance')
@Controller('vendor')
export class VendorFinanceController {
  constructor(
    private readonly getEarningsUseCase: GetVendorEarningsUseCase,
    private readonly listEntriesUseCase: ListLedgerEntriesUseCase,
    private readonly readEntriesUseCase: ReadLedgerEntriesUseCase,
    private readonly listPayoutsUseCase: ListPayoutsUseCase,
  ) {}

  @Get('earnings')
  @ApiOperation({
    operationId: 'vendorGetEarnings',
    summary: 'The store’s earnings',
    description:
      'Vendor dashboard, «الأرباح» cards: the balance, the range’s sales and Jazlah’s commission against as many days before it, the next payout and where it goes. FEATURE_DISABLED while `features.finance` is off.',
  })
  @ApiOkResponse({
    type: VendorEarningsResponseDto,
    description: 'The earnings.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...VENDOR_AUTH_ERRORS,
  )
  async getEarnings(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: FinanceRangeQueryDto,
  ): Promise<VendorEarningsResponseDto> {
    return toVendorEarningsResponse(
      await this.getEarningsUseCase.execute(
        organisationOf(user),
        query.from,
        query.to,
      ),
    );
  }

  @Get('earnings/entries')
  @ApiOperation({
    operationId: 'vendorListEarningsEntries',
    summary: 'The store’s ledger entries',
    description:
      'Vendor dashboard, «الأرباح» table: the store’s ledger, newest first, optionally within Riyadh days; `settled` once a paid payout covers it. FEATURE_DISABLED while `features.finance` is off.',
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
    ...VENDOR_AUTH_ERRORS,
  )
  async listEarningsEntries(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: FinanceEntriesQueryDto,
  ): Promise<LedgerEntryPageResponseDto> {
    const page = await this.listEntriesUseCase.execute(
      {
        vendorId: organisationOf(user),
        from: query.from ?? null,
        to: query.to ?? null,
      },
      toPageRequest(query),
    );
    return {
      items: page.items.map(toLedgerEntryResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('earnings/export')
  @ApiOperation({
    operationId: 'vendorExportEarningsEntries',
    summary: 'Export the store’s ledger entries as CSV',
    description:
      "Vendor dashboard, «الأرباح» «تصدير»: the store’s ledger entries of the Riyadh days (at most 31, both included), oldest first, as CSV text to save: UTF-8 with a BOM (Excel shows Arabic), a header row and words in `lang` (Arabic by default), amounts in SAR with 2 decimals, CRLF line ends; a cell starting with `=`, `+`, `-` or `@` is prefixed with `'` unless it is a plain number. FEATURE_DISABLED while `features.finance` is off.",
  })
  @ApiOkResponse({ type: FinanceExportResponseDto, description: 'The file.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...VENDOR_AUTH_ERRORS,
  )
  async exportEarningsEntries(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ExportFinanceRangeQueryDto,
  ): Promise<FinanceExportResponseDto> {
    const entries = await this.readEntriesUseCase.execute({
      vendorId: organisationOf(user),
      from: query.from,
      to: query.to,
    });
    return {
      fileName: `jazlah-earnings-${query.from}-${query.to}.csv`,
      content: toLedgerEntriesCsv(
        entries.map(toLedgerEntryResponse),
        query.lang,
      ),
    };
  }

  @Get('payouts')
  @ApiOperation({
    operationId: 'vendorListPayouts',
    summary: 'The store’s payouts',
    description:
      'Vendor dashboard, «الأرباح» payouts: the store’s weekly payouts newest first, with the transfer reference once paid. FEATURE_DISABLED while `features.finance` is off.',
  })
  @ApiOkResponse({
    type: PayoutPageResponseDto,
    description: 'One page of payouts.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...VENDOR_AUTH_ERRORS,
  )
  async listPayouts(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PageQueryDto,
  ): Promise<PayoutPageResponseDto> {
    const page = await this.listPayoutsUseCase.execute(
      { status: null, vendorId: organisationOf(user), from: null, to: null },
      toPageRequest(query),
    );
    return {
      items: page.items.map(toPayoutResponse),
      nextCursor: toNextCursor(page),
    };
  }
}
