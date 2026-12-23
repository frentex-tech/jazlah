import type { OccasionWindow } from './occasion-window.type';

/** The occasion rules (contract §9); money in halalas, VAT included. */
export type OccasionSettings = Readonly<{
  /** The deposit's share of a quote, 1 to 100 (100: no balance). */
  depositPct: number;
  /** More carcasses than this in one request: `needs_quote`. */
  reviewThresholdCarcasses: number;
  /** An estimate above this: `needs_quote`. */
  reviewThresholdHalalas: number;
  balanceDueDaysBefore: number;
  quoteValidityHours: number;
  carcassesPerDay: number;
  arrivalWindows: readonly OccasionWindow[];
  /** The platform vendor's products on offer, in display order. */
  productIds: readonly string[];
}>;
