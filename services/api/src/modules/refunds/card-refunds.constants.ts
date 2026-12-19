/** The repeating job that sends pending card refunds (`card-refunds.processor.ts`). */
export const CARD_REFUNDS = {
  schedulerId: 'card-refunds',
  jobName: 'send-card-refunds',
  // shortcut: a fixed minute, not configurable; move to config if operations need to tune it.
  everyMs: 60_000,
  /** How many refunds one pass sends. */
  batchSize: 50,
} as const;
