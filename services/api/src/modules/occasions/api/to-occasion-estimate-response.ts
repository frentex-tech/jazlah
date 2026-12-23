import type { OccasionEstimateView } from '../application/occasion-estimate-view.type';
import type { OccasionEstimateResponseDto } from './dto/occasion-estimate-response.dto';
import { toOccasionBreakdownResponse } from './to-occasion-breakdown-response';
import { toOccasionLineResponse } from './to-occasion-line-response';

/** An estimate (`/estimate`): lines without ids, the breakdown, the split and the review verdict. */
export function toOccasionEstimateResponse(
  view: OccasionEstimateView,
): OccasionEstimateResponseDto {
  const { estimate } = view;
  return {
    lines: view.lines.flatMap((line, index) => {
      const price = estimate.lines[index];
      return price === undefined
        ? []
        : [toOccasionLineResponse(line, null, price)];
    }),
    breakdown: toOccasionBreakdownResponse(estimate.breakdown),
    totalHalalas: estimate.total.halalas,
    vatHalalas: estimate.vat.halalas,
    depositPct: estimate.depositPct,
    depositHalalas: estimate.deposit.halalas,
    balanceHalalas: estimate.balance.halalas,
    needsQuote: estimate.reviewReason !== null,
    reviewReason: estimate.reviewReason,
  };
}
