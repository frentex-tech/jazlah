/** The finance schedules: the ledger feed (order sales and refunds) every 30 seconds, the weekly payouts every hour. */
export const FINANCE_JOBS = {
  ledgerFeed: {
    schedulerId: 'finance-ledger-feed',
    jobName: 'ledger-feed',
    everyMs: 30_000,
  },
  payouts: {
    schedulerId: 'finance-payouts',
    jobName: 'payouts',
    everyMs: 3_600_000,
  },
} as const;
