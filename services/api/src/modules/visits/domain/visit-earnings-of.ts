import { formatAnimalNumber } from './format-animal-number';
import type { ReservedAnimal } from './reserved-animal.type';
import { VISIT_EARNING_TYPES, type VisitEarning } from './visit-earning.type';
import type { VisitBooking } from './visit-booking.type';

/** The fee the vendor keeps once the visit is over: the paid fee, 0 when unpaid or refunded. */
export function paidFeeOf(
  booking: Pick<VisitBooking, 'feeHalalas' | 'feePaidAt' | 'refundStatus'>,
): number {
  return booking.feePaidAt !== null && booking.refundStatus === null
    ? booking.feeHalalas
    : 0;
}

/** E1 (visits.md §4.4): `gross` of the booking's fee earned by the vendor; null when nothing is (gross ≤ 0). */
export function visitFeeEarning(
  booking: Pick<VisitBooking, 'id' | 'number' | 'vendorId'>,
  gross: number,
): VisitEarning | null {
  if (gross <= 0) return null;
  return {
    referenceType: VISIT_EARNING_TYPES.visitFee,
    referenceId: booking.id,
    vendorId: booking.vendorId,
    grossHalalas: gross,
    reference: `VS-${booking.number}`,
  };
}

/**
 * What a cancelled animal earns the vendor (§4.4): E2, the visit-fee credit it took (the
 * credit lapses); E3, a deposit the customer paid and forfeited by cancelling. A vendor
 * cancel refunds the deposit, and a deposit never paid (expiry) earns nothing.
 */
export function cancelledAnimalEarnings(
  animal: ReservedAnimal,
): VisitEarning[] {
  if (animal.status !== 'cancelled') return [];
  return animalEarnings(
    animal,
    animal.cancelReason === 'customer_cancelled' &&
      animal.depositPaidAt !== null &&
      animal.refundStatus === null,
  );
}

/**
 * What a slaughtered animal earns the vendor when its order is then cancelled or returned
 * (§4.4, the manager's H1): the credit (E2) and a paid deposit (E3) stay the vendor's;
 * the order's refund covers only what was paid on the order.
 */
export function unsoldSlaughteredAnimalEarnings(
  animal: ReservedAnimal,
): VisitEarning[] {
  if (animal.status !== 'slaughtered') return [];
  return animalEarnings(
    animal,
    animal.depositPaidAt !== null && animal.refundStatus === null,
  );
}

function animalEarnings(
  animal: ReservedAnimal,
  depositKept: boolean,
): VisitEarning[] {
  const earned = (
    referenceType: VisitEarning['referenceType'],
    grossHalalas: number,
  ): VisitEarning => ({
    referenceType,
    referenceId: animal.id,
    vendorId: animal.vendorId,
    grossHalalas,
    reference: formatAnimalNumber(animal.number),
  });
  const entries: VisitEarning[] = [];
  if (animal.visitFeeCredit.halalas > 0)
    entries.push(
      earned(VISIT_EARNING_TYPES.visitFeeCredit, animal.visitFeeCredit.halalas),
    );
  if (depositKept && animal.deposit.halalas > 0)
    entries.push(
      earned(VISIT_EARNING_TYPES.animalDeposit, animal.deposit.halalas),
    );
  return entries;
}
