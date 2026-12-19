/**
 * The rating request: orders write an outbox entry on `topic` when an order is
 * delivered or collected; the sweep (`job`, every 5 minutes) sends the customer a
 * `rating_request` notification once the entry is `delayMs` old.
 */
export const RATING_REQUESTS = {
  topic: 'ratings.rating-request',
  delayMs: 2 * 60 * 60 * 1000,
  job: {
    schedulerId: 'rating-requests',
    jobName: 'send-rating-requests',
    everyMs: 300_000,
  },
} as const;
