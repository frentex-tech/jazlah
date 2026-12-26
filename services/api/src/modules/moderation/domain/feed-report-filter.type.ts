import type { FeedPostRef } from './feed-post-ref.type';
import type { ReportReason } from './report-reason.type';
import type { ReportTargetType } from './report-target-type.type';

/**
 * The filters of `GET /v1/admin/feed/reports` (contract §5.4). `closed` covers `actioned`
 * and `dismissed`. `contexts` keeps the reports about those posts (the `city` filter);
 * `search` matches the report `number` or the reporter's or reported user's name (`text`).
 * `from`/`to` are Riyadh days (`yyyy-MM-dd`) on `createdAt`.
 */
export type FeedReportFilter = Readonly<{
  status?: 'open' | 'in_review' | 'closed';
  targetType?: ReportTargetType;
  reason?: ReportReason;
  contexts?: readonly FeedPostRef[];
  search?: Readonly<{ text: string; number: number | null }>;
  from?: string;
  to?: string;
}>;
