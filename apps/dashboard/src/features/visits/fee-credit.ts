import type { VisitBooking } from './types';

/**
 * The booking's fee-credit row (QA P5U-5). `feeCreditAvailable` is the store's policy copied at booking, not "still
 * available"; `feeCreditHalalas` is what the next animal can still take, and drops to 0 once one took some (§3.4, #1068).
 * An animal whose deposit is its whole price takes none, so the credit can be there with an animal on the booking.
 */
export type FeeCredit = 'off' | 'none' | 'used' | 'now' | 'later' | 'ended';

export function feeCreditOf(b: Pick<VisitBooking, 'feeCreditAvailable' | 'feeCreditHalalas' | 'status' | 'animals'>): FeeCredit {
  if (!b.feeCreditAvailable) return 'off';
  if (b.status === 'cancelled' || b.status === 'no_show' || b.status === 'expired') return 'none';
  if (b.feeCreditHalalas > 0) return 'now';
  if ((b.animals?.length ?? 0) > 0) return 'used';
  return b.status === 'booked' || b.status === 'pending_payment' ? 'later' : 'ended';
}
