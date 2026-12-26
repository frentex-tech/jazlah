import type { FeedReport } from './feed-report.type';

/** A report as `POST /v1/customer/reports` decides it; the id and number come from the database, the status is `open`. */
export type NewFeedReport = Omit<
  FeedReport,
  'id' | 'number' | 'status' | 'closedAt'
>;
