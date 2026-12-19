import type { LedgerTotals } from '../domain/ledger-totals.type';
import type { VendorEarnings } from '../application/vendor-earnings.type';
import type { EarningsTotalsResponseDto } from './dto/earnings-totals-response.dto';
import type { VendorEarningsResponseDto } from './dto/vendor-earnings-response.dto';

/** The store's earnings as the API sends them. */
export function toVendorEarningsResponse(
  earnings: VendorEarnings,
): VendorEarningsResponseDto {
  return {
    balanceHalalas: earnings.balance.halalas,
    commissionBasisPoints: earnings.commissionBasisPoints,
    current: toTotals(earnings.current),
    previous: toTotals(earnings.previous),
    nextPayout:
      earnings.nextPayout === null
        ? null
        : {
            date: earnings.nextPayout.date,
            amountHalalas: earnings.nextPayout.amount.halalas,
          },
    payoutAccount: earnings.payoutAccount,
    payoutDay: earnings.payoutDay,
  };
}

function toTotals(totals: LedgerTotals): EarningsTotalsResponseDto {
  return {
    salesHalalas: totals.sales.halalas,
    commissionHalalas: totals.commission.halalas,
    netHalalas: totals.sales.subtract(totals.commission).halalas,
    completedOrders: totals.orders,
  };
}
