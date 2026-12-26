import type { FeedReport } from '../domain/feed-report.type';

/** The reporter's report; `created` is false when an open one already existed (the controller answers 200, not 201). */
export type CreatedFeedReport = Readonly<{
  report: FeedReport;
  created: boolean;
}>;
