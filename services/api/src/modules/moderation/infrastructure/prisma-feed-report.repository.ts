import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { DbContext } from '@infra/database/db-context';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { UsersService } from '@modules/users';
import type { AdminFeedReport } from '../domain/admin-feed-report.type';
import type { FeedPostRef } from '../domain/feed-post-ref.type';
import type { FeedPostType } from '../domain/feed-post-type.type';
import type { FeedReport } from '../domain/feed-report.type';
import type { FeedReportCounts } from '../domain/feed-report-counts.type';
import type { FeedReportFilter } from '../domain/feed-report-filter.type';
import type { NewFeedReport } from '../domain/new-feed-report.type';
import type { FeedReportRepository } from '../domain/ports/feed-report.repository.port';
import { REPORT_STATUS_GROUPS } from '../domain/report-status-groups.constants';
import type { ReportStatus } from '../domain/report-status.type';
import { ModerationMapper } from './moderation.mapper';
import { ProfilesAndStaffModerationNames } from './profiles-and-staff-moderation-names';

const OPEN = { in: [...REPORT_STATUS_GROUPS.open] };
const OPEN_KEY = 'feed_reports_open_key';

const about = (ref: FeedPostRef): Prisma.FeedReportWhereInput => ({
  contextType: ref.type,
  contextId: ref.id,
});

/**
 * `FeedReportRepository` on `feed_reports`. One open report per reporter and target is
 * the partial unique index `feed_reports_open_key`; status moves are conditional updates.
 * Names come from customer profiles, the reported user's ban from users.
 */
@Injectable()
export class PrismaFeedReportRepository implements FeedReportRepository {
  constructor(
    private readonly db: DbContext,
    private readonly names: ProfilesAndStaffModerationNames,
    private readonly users: UsersService,
  ) {}

  async createOrFindOpen(
    report: NewFeedReport,
  ): Promise<Readonly<{ report: FeedReport; created: boolean }>> {
    const open = await this.findOpen(report);
    if (open !== null) return { report: open, created: false };
    try {
      const row = await this.db.client.feedReport.create({
        data: {
          reporterId: report.reporterId,
          targetType: report.targetType,
          targetId: report.targetId,
          reportedUserId: report.reportedUserId,
          reason: report.reason,
          note: report.note,
          contextType: report.context.type,
          contextId: report.context.id,
          contextTitle: report.contextTitle,
          createdAt: report.createdAt,
        },
      });
      return { report: ModerationMapper.toReport(row), created: true };
    } catch (error) {
      // A parallel insert won the index (outside a transaction, so this query can follow).
      // shortcut: if an admin closed the winner in between, the conflict is mapped as is and the client retries; loop here if that shows up.
      const raced = isConflictOn(error, OPEN_KEY)
        ? await this.findOpen(report)
        : null;
      if (raced !== null) return { report: raced, created: false };
      mapPrismaError(error);
    }
  }

  async find(id: string): Promise<FeedReport | null> {
    const row = await this.query(() =>
      this.db.client.feedReport.findUnique({ where: { id } }),
    );
    return row === null ? null : ModerationMapper.toReport(row);
  }

  async findForAdmin(id: string): Promise<AdminFeedReport | null> {
    const report = await this.find(id);
    return report === null ? null : ((await this.toAdmin([report]))[0] ?? null);
  }

  async lockForWrite(id: string): Promise<FeedReport | null> {
    await this.query(
      () => this.db.client.$queryRaw`
        SELECT "id" FROM "feed_reports" WHERE "id" = ${id}::uuid FOR UPDATE`,
    );
    return this.find(id);
  }

  async updateStatus(
    id: string,
    expected: ReportStatus,
    next: ReportStatus,
    at: Date,
  ): Promise<FeedReport | null> {
    const { count } = await this.query(() =>
      this.db.client.feedReport.updateMany({
        where: { id, status: expected },
        data: { status: next, closedAt: isOpen(next) ? null : at },
      }),
    );
    return count === 0 ? null : this.find(id);
  }

  async list(
    filter: FeedReportFilter,
    page: PageRequest,
  ): Promise<Page<AdminFeedReport>> {
    const where = await this.toWhere(filter);
    const rows = await this.query(() =>
      this.db.client.feedReport.findMany({
        where: { AND: [where], ...keysetAfter(page.cursor) },
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
      }),
    );
    const found = toPage(
      rows.map((row) => ModerationMapper.toReport(row)),
      page.limit,
    );
    return { ...found, items: await this.toAdmin(found.items) };
  }

  async counts(): Promise<FeedReportCounts> {
    const groups = await this.query(() =>
      this.db.client.feedReport.groupBy({
        by: ['targetType', 'status'],
        _count: { _all: true },
      }),
    );
    const count = (
      type: FeedReport['targetType'],
      statuses: readonly ReportStatus[],
    ) =>
      groups
        .filter((g) => g.targetType === type && statuses.includes(g.status))
        .reduce((sum, g) => sum + g._count._all, 0);
    const of = (type: FeedReport['targetType']) => ({
      open: count(type, ['open']),
      in_review: count(type, ['in_review']),
      closed: count(type, REPORT_STATUS_GROUPS.closed),
    });
    return {
      listing: of('listing'),
      buy_request: of('buy_request'),
      conversation: of('conversation'),
    };
  }

  countEarlierAgainst(reportedUserId: string, before: Date): Promise<number> {
    return this.query(() =>
      this.db.client.feedReport.count({
        where: { reportedUserId, createdAt: { lt: before } },
      }),
    );
  }

  async openPostIds(type: FeedPostType): Promise<readonly string[]> {
    const rows = await this.query(() =>
      this.db.client.feedReport.findMany({
        where: { contextType: type, status: OPEN },
        distinct: ['contextId'],
        select: { contextId: true },
      }),
    );
    return rows.map((row) => row.contextId);
  }

  async countOpenByPosts(
    refs: readonly FeedPostRef[],
  ): Promise<ReadonlyMap<string, number>> {
    if (refs.length === 0) return new Map();
    const groups = await this.query(() =>
      this.db.client.feedReport.groupBy({
        by: ['contextType', 'contextId'],
        where: { status: OPEN, OR: refs.map(about) },
        _count: { _all: true },
      }),
    );
    return new Map(groups.map((g) => [g.contextId, g._count._all]));
  }

  async listForPost(
    ref: FeedPostRef,
    limit: number,
  ): Promise<readonly FeedReport[]> {
    const rows = await this.query(() =>
      this.db.client.feedReport.findMany({
        where: about(ref),
        orderBy: [...KEYSET_ORDER],
        take: limit,
      }),
    );
    return rows.map((row) => ModerationMapper.toReport(row));
  }

  closeOpenAgainst(
    reportedUserId: string,
    exceptId: string | null,
    at: Date,
  ): Promise<readonly string[]> {
    return this.closeOpen({ reportedUserId }, exceptId, at);
  }

  closeOpenAbout(
    ref: FeedPostRef,
    ownerId: string,
    exceptId: string | null,
    at: Date,
  ): Promise<readonly string[]> {
    return this.closeOpen(
      { AND: [about(ref), { reportedUserId: ownerId }] },
      exceptId,
      at,
    );
  }

  private async closeOpen(
    where: Prisma.FeedReportWhereInput,
    exceptId: string | null,
    at: Date,
  ): Promise<readonly string[]> {
    const rows = await this.query(() =>
      this.db.client.feedReport.updateManyAndReturn({
        where: {
          ...where,
          status: OPEN,
          ...(exceptId === null ? {} : { id: { not: exceptId } }),
        },
        data: { status: 'actioned', closedAt: at },
        select: { id: true },
      }),
    );
    return rows.map((row) => row.id);
  }

  private async findOpen(report: NewFeedReport): Promise<FeedReport | null> {
    const row = await this.query(() =>
      this.db.client.feedReport.findFirst({
        where: {
          reporterId: report.reporterId,
          targetType: report.targetType,
          targetId: report.targetId,
          status: OPEN,
        },
      }),
    );
    return row === null ? null : ModerationMapper.toReport(row);
  }

  private async toWhere(
    filter: FeedReportFilter,
  ): Promise<Prisma.FeedReportWhereInput> {
    const all: Prisma.FeedReportWhereInput[] = [];
    if (filter.status !== undefined)
      all.push({
        status:
          filter.status === 'closed'
            ? { in: [...REPORT_STATUS_GROUPS.closed] }
            : filter.status,
      });
    if (filter.targetType !== undefined)
      all.push({ targetType: filter.targetType });
    if (filter.reason !== undefined) all.push({ reason: filter.reason });
    if (filter.contexts !== undefined)
      all.push(
        filter.contexts.length === 0
          ? { id: { in: [] } }
          : { OR: filter.contexts.map(about) },
      );
    if (filter.from !== undefined)
      all.push({ createdAt: { gte: RiyadhCalendar.startOf(filter.from) } });
    if (filter.to !== undefined)
      all.push({
        createdAt: {
          lt: RiyadhCalendar.startOf(RiyadhCalendar.addDays(filter.to, 1)),
        },
      });
    const { search } = filter;
    if (search !== undefined) {
      const ids = await this.names.customersNamed(search.text);
      all.push({
        OR: [
          ...(search.number === null ? [] : [{ number: search.number }]),
          { reporterId: { in: ids } },
          { reportedUserId: { in: ids } },
        ],
      });
    }
    return { AND: all };
  }

  private async toAdmin(
    reports: readonly FeedReport[],
  ): Promise<AdminFeedReport[]> {
    const reported = reports.map((r) => r.reportedUserId);
    const [names, bans] = await Promise.all([
      this.names.customers([...reports.map((r) => r.reporterId), ...reported]),
      this.users.feedBansOf([...new Set(reported)]),
    ]);
    const banned = new Set(
      [...bans.values()].filter((b) => b.feedBanned).map((b) => b.id),
    );
    return reports.map((r) => ModerationMapper.toAdminReport(r, names, banned));
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}

const isOpen = (status: ReportStatus): boolean =>
  (REPORT_STATUS_GROUPS.open as readonly ReportStatus[]).includes(status);

/** Whether `error` is a violation of the constraint `name`, as mapPrismaError reads it. */
function isConflictOn(error: unknown, name: string): boolean {
  try {
    mapPrismaError(error);
  } catch (mapped) {
    return (
      mapped instanceof AppError &&
      mapped.code === ErrorCode.CONFLICT &&
      typeof mapped.details === 'object' &&
      mapped.details !== null &&
      'constraint' in mapped.details &&
      mapped.details.constraint === name
    );
  }
}
