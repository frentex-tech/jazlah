/** The finance schedules: the ledger feed (order sales and refunds) every 30 seconds. */
export const FINANCE_JOBS = {
  ledgerFeed: {
    schedulerId: 'finance-ledger-feed',
    jobName: 'ledger-feed',
    everyMs: 30_000,
  },
} as const;
