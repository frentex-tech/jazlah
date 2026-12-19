import type { FinanceSummary } from '../application/finance-summary.type';
import type { FinanceSummaryResponseDto } from './dto/finance-summary-response.dto';

/** The finance cards as the API sends them. */
export function toFinanceSummaryResponse(
  summary: FinanceSummary,
): FinanceSummaryResponseDto {
  return {
    salesHalalas: summary.sales.halalas,
    commissionHalalas: summary.commission.halalas,
    previousSalesHalalas: summary.previousSales.halalas,
    previousCommissionHalalas: summary.previousCommission.halalas,
    vendorDuesHalalas: summary.vendorDues.halalas,
    onHoldHalalas: summary.onHold.halalas,
  };
}
