import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { keysetPage } from '@common/pagination/keyset-page.fake';
import type { AdminFeedReport } from '../admin-feed-report.type';
import type { FeedPostRef } from '../feed-post-ref.type';
import type { FeedPostType } from '../feed-post-type.type';
import type { FeedReport } from '../feed-report.type';
import type { FeedReportCounts } from '../feed-report-counts.type';
import type { FeedReportFilter } from '../feed-report-filter.type';
import type { NewFeedReport } from '../new-feed-report.type';
import type { FeedReportRepository } from '../ports/feed-report.repository.port';
import { REPORT_STATUS_GROUPS } from '../report-status-groups.constants';
import type { ReportStatus } from '../report-status.type';

const isOpen = (status: ReportStatus): boolean =>
  (REPORT_STATUS_GROUPS.open as readonly ReportStatus[]).includes(status);

const isAbout = (report: FeedReport, ref: FeedPostRef): boolean =>
  report.context.type === ref.type && report.context.id === ref.id;

/**
 * FeedReportRepository in memory (unit tests only). Ids are `report-1`…, numbers start at
 * 2001 as the sequence does; `locks` lists the ids locked. `names` and `isBanned` answer the
 * admin read model. `list` honours `status`, `targetType` and `search.number` only.
 */
export class InMemoryFeedReports implements FeedReportRepository {
  reports: FeedReport[] = [];
  locks: string[] = [];
  private nextNumber = 2001;

  constructor(
    private readonly names: ReadonlyMap<string, string> = new Map(),
    private readonly isBanned: (userId: string) => boolean = () => false,
  ) {}

  createOrFindOpen(
    report: NewFeedReport,
  ): Promise<{ report: FeedReport; created: boolean }> {
    const existing = this.reports.find(
      (r) =>
        r.reporterId === report.reporterId &&
        r.targetType === report.targetType &&
        r.targetId === report.targetId &&
        isOpen(r.status),
    );
    if (existing !== undefined)
      return Promise.resolve({ report: existing, created: false });
    const number = this.nextNumber++;
    const stored: FeedReport = {
      ...report,
      id: `report-${number - 2000}`,
      number,
      status: 'open',
      closedAt: null,
    };
    this.reports.push(stored);
    return Promise.resolve({ report: stored, created: true });
  }

  find(id: string): Promise<FeedReport | null> {
    return Promise.resolve(this.reports.find((r) => r.id === id) ?? null);
  }

  findForAdmin(id: string): Promise<AdminFeedReport | null> {
    const report = this.reports.find((r) => r.id === id);
    return Promise.resolve(report === undefined ? null : this.toAdmin(report));
  }

  lockForWrite(id: string): Promise<FeedReport | null> {
    this.locks.push(id);
    return this.find(id);
  }

  updateStatus(
    id: string,
    expected: ReportStatus,
    next: ReportStatus,
    at: Date,
  ): Promise<FeedReport | null> {
    const report = this.reports.find((r) => r.id === id);
    if (report?.status !== expected) return Promise.resolve(null);
    return Promise.resolve(this.put(report, next, at));
  }

  list(
    filter: FeedReportFilter,
    page: PageRequest,
  ): Promise<Page<AdminFeedReport>> {
    const rows = this.reports.filter(
      (r) =>
        (filter.status === undefined ||
          (filter.status === 'closed'
            ? !isOpen(r.status)
            : r.status === filter.status)) &&
        (filter.targetType === undefined ||
          r.targetType === filter.targetType) &&
        (filter.search?.number == null || r.number === filter.search.number),
    );
    const found = keysetPage(rows, page);
    return Promise.resolve({
      ...found,
      items: found.items.map((r) => this.toAdmin(r)),
    });
  }

  counts(): Promise<FeedReportCounts> {
    const count = (type: FeedReport['targetType']) => {
      const of = this.reports.filter((r) => r.targetType === type);
      return {
        open: of.filter((r) => r.status === 'open').length,
        in_review: of.filter((r) => r.status === 'in_review').length,
        closed: of.filter((r) => !isOpen(r.status)).length,
      };
    };
    return Promise.resolve({
      listing: count('listing'),
      buy_request: count('buy_request'),
      conversation: count('conversation'),
    });
  }

  countEarlierAgainst(reportedUserId: string, before: Date): Promise<number> {
    return Promise.resolve(
      this.reports.filter(
        (r) => r.reportedUserId === reportedUserId && r.createdAt < before,
      ).length,
    );
  }

  openPostIds(type: FeedPostType): Promise<readonly string[]> {
    return Promise.resolve([
      ...new Set(
        this.reports
          .filter((r) => r.context.type === type && isOpen(r.status))
          .map((r) => r.context.id),
      ),
    ]);
  }

  countOpenByPosts(
    refs: readonly FeedPostRef[],
  ): Promise<ReadonlyMap<string, number>> {
    const counts = new Map<string, number>();
    for (const ref of refs) {
      const n = this.reports.filter(
        (r) => isAbout(r, ref) && isOpen(r.status),
      ).length;
      if (n > 0) counts.set(ref.id, n);
    }
    return Promise.resolve(counts);
  }

  listForPost(ref: FeedPostRef, limit: number): Promise<readonly FeedReport[]> {
    return Promise.resolve(
      keysetPage(
        this.reports.filter((r) => isAbout(r, ref)),
        { cursor: null, limit },
      ).items,
    );
  }

  closeOpenAgainst(
    reportedUserId: string,
    exceptId: string | null,
    at: Date,
  ): Promise<readonly string[]> {
    return Promise.resolve(
      this.closeWhere((r) => r.reportedUserId === reportedUserId, exceptId, at),
    );
  }

  closeOpenAbout(
    ref: FeedPostRef,
    ownerId: string,
    exceptId: string | null,
    at: Date,
  ): Promise<readonly string[]> {
    return Promise.resolve(
      this.closeWhere(
        (r) => isAbout(r, ref) && r.reportedUserId === ownerId,
        exceptId,
        at,
      ),
    );
  }

  private closeWhere(
    match: (report: FeedReport) => boolean,
    exceptId: string | null,
    at: Date,
  ): string[] {
    const due = this.reports.filter(
      (r) => r.id !== exceptId && isOpen(r.status) && match(r),
    );
    return due.map((r) => this.put(r, 'actioned', at).id);
  }

  private put(report: FeedReport, status: ReportStatus, at: Date): FeedReport {
    const stored: FeedReport = {
      ...report,
      status,
      closedAt: isOpen(status) ? null : at,
    };
    this.reports = this.reports.map((r) => (r.id === report.id ? stored : r));
    return stored;
  }

  private toAdmin(report: FeedReport): AdminFeedReport {
    return {
      ...report,
      reporter: {
        id: report.reporterId,
        name: this.names.get(report.reporterId) ?? null,
      },
      reportedUser: {
        id: report.reportedUserId,
        name: this.names.get(report.reportedUserId) ?? null,
        feedBanned: this.isBanned(report.reportedUserId),
      },
    };
  }
}
