import type { Money } from '@common/money/money';
import type { OccasionClosedDay } from './occasion-closed-day.type';

/** The operations settings an occasion request obeys (`ops`), read on every call. */
export type OccasionOperations = Readonly<{
  /** `deliveryFeeHalalas`: the estimate's delivery (0 for pickup). */
  deliveryFee: Money;
  /** `cutoffs.occasion.leadDays`. */
  leadDays: number;
  /** `cutoffs.occasion.time`, Riyadh `HH:mm`; null: no cut-off time. */
  cutoffTime: string | null;
  bookingHorizonDays: number;
  closedDays: readonly OccasionClosedDay[];
  /** Ordering is paused: `POST` is ORDERING_PAUSED. */
  isPaused: boolean;
  /**
   * Cash on delivery for an occasion balance (contract §4.3): offered while `codEnabled`
   * and `occasion` is in `codAllowedOrderTypes` (`codForOccasions`), up to `codMax`
   * (`codMaxOrderHalalas`; null: no cap).
   */
  codForOccasions: boolean;
  codMax: Money | null;
}>;
