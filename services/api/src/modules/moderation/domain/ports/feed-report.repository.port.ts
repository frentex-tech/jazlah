import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { AdminFeedReport } from '../admin-feed-report.type';
import type { FeedPostRef } from '../feed-post-ref.type';
import type { FeedPostType } from '../feed-post-type.type';
import type { FeedReport } from '../feed-report.type';
import type { FeedReportCounts } from '../feed-report-counts.type';
import type { FeedReportFilter } from '../feed-report-filter.type';
import type { NewFeedReport } from '../new-feed-report.type';
import type { ReportStatus } from '../report-status.type';

export const FEED_REPORTS = Symbol('FEED_REPORTS');

/**
 * Customer reports (table `feed_reports`). Writes run inside the caller's transaction;
 * take `lockForWrite` first. "Open" means `open` or `in_review` (`REPORT_STATUS_GROUPS`);
 * a report is about a post through its `context`.
 */
export interface FeedReportRepository {
  /**
   * Stores a new `open` report, or answers the reporter's open one on the same target
   * (`created: false`): the partial unique index decides, a conflict from a parallel insert
   * included. Runs outside a transaction (a caught conflict would abort it).
   */
  createOrFindOpen(
    report: NewFeedReport,
  ): Promise<Readonly<{ report: FeedReport; created: boolean }>>;

  find(id: string): Promise<FeedReport | null>;

  findForAdmin(id: string): Promise<AdminFeedReport | null>;

  /** The report with its row locked (`SELECT … FOR UPDATE`); null for none. */
  lockForWrite(id: string): Promise<FeedReport | null>;

  /**
   * Moves a report from `expected` to `next` (a conditional update on the status, so a
   * second admin acting at once gets null), setting `closed_at = at` when `next` is closed.
   */
  updateStatus(
    id: string,
    expected: ReportStatus,
    next: ReportStatus,
    at: Date,
  ): Promise<FeedReport | null>;

  /** Newest first. */
  list(
    filter: FeedReportFilter,
    page: PageRequest,
  ): Promise<Page<AdminFeedReport>>;

  /** Whatever the filters. */
  counts(): Promise<FeedReportCounts>;

  /** Reports against `reportedUserId` made before `before`, whatever their status («بلاغات سابقة»). */
  countEarlierAgainst(reportedUserId: string, before: Date): Promise<number>;

  /** The ids of the posts of `type` with an open report (`reported=true`). */
  openPostIds(type: FeedPostType): Promise<readonly string[]>;

  /** Open reports per post id; a post with none is absent. */
  countOpenByPosts(
    refs: readonly FeedPostRef[],
  ): Promise<ReadonlyMap<string, number>>;

  /** The newest `limit` reports about the post, conversation reports on it included. */
  listForPost(ref: FeedPostRef, limit: number): Promise<readonly FeedReport[]>;

  /** Closes as `actioned` every open report against the user but `exceptId`; the ids closed (the ban cascade, §3.2). */
  closeOpenAgainst(
    reportedUserId: string,
    exceptId: string | null,
    at: Date,
  ): Promise<readonly string[]>;

  /**
   * Closes as `actioned` every open report about the post against its owner (`ownerId`)
   * but `exceptId`; the ids closed (the removal cascade, §3.2). A report against someone
   * else, as a buyer reported in a chat about the post, stays open.
   */
  closeOpenAbout(
    ref: FeedPostRef,
    ownerId: string,
    exceptId: string | null,
    at: Date,
  ): Promise<readonly string[]>;
}
