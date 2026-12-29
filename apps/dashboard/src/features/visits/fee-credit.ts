import type { VisitBooking } from './types';

/**
 * The booking's fee-credit row (QA P5U-5). `feeCreditAvailable` is the store's policy copied at booking, not "still
 * available"; `feeCreditHalalas` follows visits.md §3.4 and does not drop when an animal takes the credit, while only the
 * first animal ever gets it (§4.3): so a booking with any animal shows it used.
 */
export type FeeCredit = 'off' | 'none' | 'used' | 'now' | 'later' | 'ended';

export function feeCreditOf(b: Pick<VisitBooking, 'feeCreditAvailable' | 'feeCreditHalalas' | 'status' | 'animals'>): FeeCredit {
  if (!b.feeCreditAvailable) return 'off';
  if (b.status === 'cancelled' || b.status === 'no_show' || b.status === 'expired') return 'none';
  if ((b.animals?.length ?? 0) > 0) return 'used';
  if (b.feeCreditHalalas > 0) return 'now';
  return b.status === 'booked' || b.status === 'pending_payment' ? 'later' : 'ended';
}
