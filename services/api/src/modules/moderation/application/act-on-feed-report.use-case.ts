import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { assertPostAction } from '../domain/assert-post-action';
import { assertReportAction } from '../domain/assert-report-action';
import { checkReportActionInput } from '../domain/check-report-action-input';
import type { FeedReport } from '../domain/feed-report.type';
import { formatReportNumber } from '../domain/format-report-number';
import { POST_REMOVAL_REASONS } from '../domain/post-removal-reasons.constants';
import { FEED_BANS, type FeedBans } from '../domain/ports/feed-bans.port';
import { FEED_POSTS, type FeedPosts } from '../domain/ports/feed-posts.port';
import {
  FEED_REPORTS,
  type FeedReportRepository,
} from '../domain/ports/feed-report.repository.port';
import {
  MODERATION_ACTION_LOG,
  type ModerationActionLog,
} from '../domain/ports/moderation-action-log.port';
import {
  MODERATION_NOTICES,
  type ModerationNotices,
} from '../domain/ports/moderation-notices.port';
import { REPORT_ACTION_KINDS } from '../domain/report-action-kinds.constants';
import type { ReportActionInput } from '../domain/report-action-input.type';
import type { ReportStatus } from '../domain/report-status.type';
import { REPORT_AUDIT } from '../domain/report-audit-actions.constants';
import { toModerationNote } from '../domain/to-moderation-note';
import { banLockedFeedUser } from './ban-locked-feed-user';
import type { FeedReportView } from './feed-report-view.type';
import { loadFeedReportView } from './load-feed-report-view';
import { removeLockedFeedPost } from './remove-locked-feed-post';

/**
 * An admin acts on a report (contract §3.2, §5.4): `remove_content` removes the report's
 * post (§5.3), `warn` sends `feed_warning`, `ban` bans the reported user with this report
 * (§5.5), `close` and `dismiss` only close it. The report moves by one conditional update on
 * the status read under its lock, so the second of two admins gets REPORT_ACTION_NOT_ALLOWED;
 * `remove_content` needs the post's owner to be the reported user (a conversation report
 * may be against the buyer), a post removed meanwhile gives LISTING_ACTION_NOT_ALLOWED, a user banned meanwhile
 * REPORT_ACTION_NOT_ALLOWED (`ban` is no longer offered). Each step writes its action row,
 * its audit row and its notice, and a ban or removal runs the cascade, in one transaction.
 * Every check runs before the report moves. The post or the user is locked before the
 * report, as §5.3 and §5.5 do (one lock order, so two actions cannot deadlock each other).
 */
@Injectable()
export class ActOnFeedReportUseCase {
  constructor(
    @Inject(FEED_REPORTS) private readonly reports: FeedReportRepository,
    @Inject(MODERATION_ACTION_LOG) private readonly log: ModerationActionLog,
    @Inject(FEED_POSTS) private readonly posts: FeedPosts,
    @Inject(FEED_BANS) private readonly bans: FeedBans,
    @Inject(MODERATION_NOTICES) private readonly notices: ModerationNotices,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    adminId: string,
    ip: string | null,
    reportId: string,
    input: ReportActionInput,
  ): Promise<FeedReportView> {
    const details = checkReportActionInput(input);
    if (details.length > 0)
      throw new AppError(ErrorCode.VALIDATION_FAILED, { details });
    const now = this.clock.now();
    await this.transactions.run(async () => {
      const seen = await this.reports.find(reportId);
      if (seen === null) throw new AppError(ErrorCode.NOT_FOUND);
      const post =
        input.action === 'remove_content'
          ? await this.posts.lockForWrite(seen.context)
          : null;
      const user =
        input.action === 'ban'
          ? await this.bans.lockForWrite(seen.reportedUserId)
          : await this.bans.find(seen.reportedUserId);
      const report = await this.reports.lockForWrite(reportId);
      if (report === null) throw new AppError(ErrorCode.NOT_FOUND);
      const steps = await this.log.listForReport(reportId);
      if (input.action === 'remove_content' && post === null)
        throw new AppError(ErrorCode.NOT_FOUND);
      if (input.action === 'ban' && user === null)
        throw new AppError(ErrorCode.NOT_FOUND);
      const next = assertReportAction(
        {
          status: report.status,
          hasWarned: steps.some((step) => step.kind === 'report_warned'),
          reportedUserBanned: user?.feedBanned ?? false,
          // A post gone since the GET answers LISTING_ACTION_NOT_ALLOWED below, not this.
          contextRemovable: post?.ownerId === report.reportedUserId,
        },
        input.action,
      );
      // Refused before the report moves, so nothing depends on the rollback.
      if (post !== null) assertPostAction(post.status, 'remove');
      const moved = await this.reports.updateStatus(
        reportId,
        report.status,
        next,
        now,
      );
      if (moved === null)
        throw new AppError(ErrorCode.REPORT_ACTION_NOT_ALLOWED, {
          details: { status: report.status, action: input.action },
        });
      const note = toModerationNote(input.note);
      // post and user were checked non-null for their action above.
      if (input.action === 'remove_content') {
        if (post === null) throw new AppError(ErrorCode.INTERNAL_ERROR);
        const reasonCode = POST_REMOVAL_REASONS.find(
          (code) => code === input.reasonCode,
        );
        // checkReportActionInput refused any other reasonCode.
        if (reasonCode === undefined)
          throw new AppError(ErrorCode.INTERNAL_ERROR);
        await removeLockedFeedPost(this.sources(), post, {
          reasonCode,
          note,
          actorId: adminId,
          ip,
          report,
          at: now,
        });
      } else if (input.action === 'ban') {
        if (user === null) throw new AppError(ErrorCode.INTERNAL_ERROR);
        await banLockedFeedUser(this.sources(), user, {
          // Never empty: checkReportActionInput requires a ban's note.
          reason: note ?? '',
          actorId: adminId,
          ip,
          report,
          at: now,
        });
      } else
        await this.recordReportStep(adminId, ip, moved, input.action, {
          from: report.status,
          note,
          at: now,
        });
    });
    const report = await this.reports.findForAdmin(reportId);
    if (report === null) throw new AppError(ErrorCode.NOT_FOUND);
    return loadFeedReportView(this.sources(), report);
  }

  private sources() {
    const { reports, log, posts, bans, notices, audit } = this;
    return { reports, log, posts, bans, notices, audit };
  }

  /** `warn`, `close` or `dismiss` on the moved report: the action row, the audit row and, for `warn`, `feed_warning` to the reported user. */
  private async recordReportStep(
    adminId: string,
    ip: string | null,
    report: FeedReport,
    action: 'warn' | 'close' | 'dismiss',
    {
      from,
      note,
      at,
    }: Readonly<{ from: ReportStatus; note: string | null; at: Date }>,
  ): Promise<void> {
    const step = await this.log.append({
      kind: REPORT_ACTION_KINDS[action],
      reportId: report.id,
      subjectType: 'feed_report',
      subjectId: report.id,
      causedById: null,
      actorId: adminId,
      note,
      at,
    });
    await this.audit.write({
      actorId: adminId,
      action: REPORT_AUDIT[action].action,
      entity: REPORT_AUDIT[action].entity,
      entityId: report.id,
      entityLabel: formatReportNumber(report.number),
      metadata: note === null ? {} : { note },
      ip,
      before: { status: from },
      after: { status: report.status, note },
    });
    if (action === 'warn')
      await this.notices.warned({
        actionId: step.id,
        userId: report.reportedUserId,
      });
  }
}
