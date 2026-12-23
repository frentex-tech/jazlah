import type { Money } from '@common/money/money';

/** An admin's price for a request (contract §4.2). */
export type OccasionAdminQuote = Readonly<{
  /** Replaces every line's unit price; at least one halala. */
  carcassUnit: Money;
  services: Money;
  delivery: Money;
  note: string | null;
}>;
