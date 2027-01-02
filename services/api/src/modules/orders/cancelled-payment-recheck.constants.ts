/** The repeating job that re-checks recently cancelled order payment attempts (`cancelled-payment-recheck.processor.ts`). */
export const CANCELLED_PAYMENT_RECHECK = {
  schedulerId: 'cancelled-payment-recheck',
  jobName: 'recheck-cancelled-payments',
  /** Every 2 minutes so recently cancelled attempts are caught promptly without flooding the provider. */
  everyMs: 2 * 60_000,
  /** Small batch per tick to bound provider GET /order traffic. */
  batchSize: 20,
  /** Only re-check attempts cancelled within the last 30 minutes (longer than the 15m payment window). */
  recentWindowMs: 30 * 60_000,
  /** Wait 5 minutes between checks of the same cancelled attempt (tracked in memory per worker; no schema change). */
  recheckCooldownMs: 5 * 60_000,
} as const;
