import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { VENDOR_AUTH_ERRORS } from '@common/decorators/vendor-auth-errors.constants';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { notImplemented } from '@common/errors/not-implemented';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { FinanceEntriesQueryDto } from '../dto/finance-entries-query.dto';
import { FinanceRangeQueryDto } from '../dto/finance-range-query.dto';
import { LedgerEntryPageResponseDto } from '../dto/ledger-entry-page-response.dto';
import { PayoutPageResponseDto } from '../dto/payout-page-response.dto';
import { VendorEarningsResponseDto } from '../dto/vendor-earnings-response.dto';

/** The vendor's earnings and payouts (FIN-API-1, FIN-API-2), behind the `finance` flag. */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('finance')
@Controller('vendor')
export class VendorFinanceController {
  @Get('earnings')
  @ApiTags(API_TAGS.vendorEarnings.name)
  @ApiOperation({
    operationId: 'vendorGetEarnings',
    summary: 'The store’s earnings',
    description:
      'Vendor dashboard, «الأرباح» cards: the balance, the range’s sales and Jazlah’s commission against as many days before it, the next payout and where it goes. FEATURE_DISABLED while `features.finance` is off. Until FIN-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: VendorEarningsResponseDto,
    description: 'The earnings.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...VENDOR_AUTH_ERRORS,
  )
  getEarnings(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: FinanceRangeQueryDto,
  ): Promise<VendorEarningsResponseDto> {
    return notImplemented('FIN-API-1', user, query);
  }

  @Get('earnings/entries')
  @ApiTags(API_TAGS.vendorEarnings.name)
  @ApiOperation({
    operationId: 'vendorListEarningsEntries',
    summary: 'The store’s ledger entries',
    description:
      'Vendor dashboard, «الأرباح» table: the store’s ledger, newest first, optionally within Riyadh days; `settled` once a paid payout covers it. FEATURE_DISABLED while `features.finance` is off. Until FIN-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: LedgerEntryPageResponseDto,
    description: 'One page of entries.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...VENDOR_AUTH_ERRORS,
  )
  listEarningsEntries(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: FinanceEntriesQueryDto,
  ): Promise<LedgerEntryPageResponseDto> {
    return notImplemented('FIN-API-1', user, query);
  }

  @Get('payouts')
  @ApiTags(API_TAGS.vendorEarnings.name)
  @ApiOperation({
    operationId: 'vendorListPayouts',
    summary: 'The store’s payouts',
    description:
      'Vendor dashboard, «الدفعات»: the store’s weekly payouts, newest first. FEATURE_DISABLED while `features.finance` is off. Until FIN-API-2 lands: NOT_IMPLEMENTED.',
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
  listPayouts(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PageQueryDto,
  ): Promise<PayoutPageResponseDto> {
    return notImplemented('FIN-API-2', user, query);
  }
}
