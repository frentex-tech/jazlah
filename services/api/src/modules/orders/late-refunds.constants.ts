/** The repeating job that retries pending late-capture refunds (`late-refunds.processor.ts`). */
export const LATE_REFUNDS = {
  schedulerId: 'late-refunds',
  jobName: 'retry-late-refunds',
  /** Every minute, matching `CARD_REFUNDS`. */
  everyMs: 60_000,
  /** Small batch so one pass does not tie up the worker or flood the payment provider. */
  batchSize: 25,
  /** Wait 1 minute after creation (well past the 10s provider timeout) so we do not race the immediate attempt. */
  minAgeMs: 60_000,
  /** Back off a failing row for 5 minutes so it stays pending without starving newer rows. */
  failureBackoffMs: 5 * 60_000,
} as const;
