/** What the expiry rule needs from one customer's ledger, at an instant. */
export type PointsLedgerTotals = Readonly<{
  /** Points added that expire at or before the instant. */
  expiringCredits: number;
  /** Points taken other than by expiry (redeemed, reversed, debited), as a positive number. */
  spent: number;
  /** Points already expired, as a positive number. */
  expired: number;
}>;
