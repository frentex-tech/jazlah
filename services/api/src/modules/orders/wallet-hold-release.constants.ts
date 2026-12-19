/** The repeating job that expires unpaid orders still holding a wallet part (`wallet-hold-release.processor.ts`). */
export const WALLET_HOLD_RELEASE = {
  schedulerId: 'wallet-hold-release',
  jobName: 'release-wallet-holds',
  // shortcut: a fixed minute, not configurable; move to config if operations need to tune it.
  everyMs: 60_000,
  /** How many orders one pass expires. */
  batchSize: 100,
} as const;
