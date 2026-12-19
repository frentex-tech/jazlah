import type { PayoutView } from '../application/payout-view.type';
import type { PayoutResponseDto } from './dto/payout-response.dto';

/** A payout as the API sends it. */
export function toPayoutResponse(payout: PayoutView): PayoutResponseDto {
  return {
    id: payout.id,
    number: payout.number,
    vendorId: payout.vendorId,
    vendorName: payout.vendorName,
    ibanLast4: payout.ibanLast4,
    amountHalalas: payout.amount.halalas,
    status: payout.status,
    periodStart: payout.periodStart,
    periodEnd: payout.periodEnd,
    scheduledFor: payout.scheduledFor,
    transferRef: payout.transferRef,
    paidAt: payout.paidAt,
    paidBy: payout.paidBy,
    createdAt: payout.createdAt,
  };
}
