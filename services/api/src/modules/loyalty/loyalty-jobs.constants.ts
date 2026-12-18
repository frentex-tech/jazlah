/** The loyalty schedules: order events every 30 seconds, expiry every hour (idempotent per Riyadh day). */
export const LOYALTY_JOBS = {
  orderPoints: {
    schedulerId: 'loyalty-order-points',
    jobName: 'order-points',
    everyMs: 30_000,
  },
  expiry: {
    schedulerId: 'loyalty-expiry',
    jobName: 'expire',
    everyMs: 3_600_000,
  },
} as const;
