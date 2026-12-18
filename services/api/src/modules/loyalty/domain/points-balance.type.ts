/** A customer's points now, and what expires soon. */
export type PointsBalance = Readonly<{
  balancePoints: number;
  expiringPoints: number;
  /** When the earliest of `expiringPoints` expire; null when none do. */
  expiringAt: Date | null;
}>;
