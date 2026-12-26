import type { FeedReportFilter } from '../domain/feed-report-filter.type';

/** The query of `GET /v1/admin/feed/reports` (contract §5.4), before `city` and `q` are worked out. */
export type FeedReportListQuery = Omit<
  FeedReportFilter,
  'contexts' | 'search'
> &
  Readonly<{ city?: string; q?: string }>;
