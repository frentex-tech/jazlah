import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { AuditLogWriter } from '@infra/audit/audit-log-writer';
import type { FeedBanState } from '../domain/feed-ban-state.type';
import type { FeedReport } from '../domain/feed-report.type';
import { formatReportNumber } from '../domain/format-report-number';
import { MODERATION_AUDIT } from '../domain/moderation-audit-actions.constants';
import type { FeedBans } from '../domain/ports/feed-bans.port';
import type { FeedReportRepository } from '../domain/ports/feed-report.repository.port';
import type { ModerationActionLog } from '../domain/ports/moderation-action-log.port';
import type { ModerationNotices } from '../domain/ports/moderation-notices.port';
import { closeByCascade } from './close-by-cascade';

/**
 * Bans a user the caller has locked (contract §5.5, from §5.5 or a report's `ban`):
 * FEED_BAN_UNCHANGED `{ feedBanned: true }` when already banned; then the ban with its
 * `reportId`, the `user_banned` step, the audit row, `feed_banned` with the reason, and the
 * cascade over every other open report against the user. In the caller's transaction.
 */
export async function banLockedFeedUser(
  sources: Readonly<{
    bans: Pick<FeedBans, 'ban'>;
    reports: Pick<FeedReportRepository, 'closeOpenAgainst'>;
    log: Pick<ModerationActionLog, 'append'>;
    audit: Pick<AuditLogWriter, 'write'>;
    notices: Pick<ModerationNotices, 'banned'>;
  }>,
  user: FeedBanState,
  ban: Readonly<{
    reason: string;
    actorId: string;
    ip: string | null;
    report: FeedReport | null;
    at: Date;
  }>,
): Promise<FeedBanState> {
  if (user.feedBanned)
    throw new AppError(ErrorCode.FEED_BAN_UNCHANGED, {
      details: { feedBanned: true },
    });
  const { reason, actorId, ip, report, at } = ban;
  const reportId = report?.id ?? null;
  const stored = await sources.bans.ban(user.id, {
    reason,
    actorId,
    reportId,
    at,
  });
  const step = await sources.log.append({
    kind: 'user_banned',
    reportId,
    subjectType: 'user',
    subjectId: user.id,
    causedById: null,
    actorId,
    note: reason,
    at,
  });
  await sources.audit.write({
    actorId,
    action: MODERATION_AUDIT.userBanned.action,
    entity: MODERATION_AUDIT.userBanned.entity,
    entityId: user.id,
    entityLabel: user.name,
    metadata: { reason, ...(reportId === null ? {} : { reportId }) },
    ip,
    after: {
      reason,
      ...(report === null
        ? {}
        : { reportNumber: formatReportNumber(report.number) }),
    },
  });
  await sources.notices.banned({ actionId: step.id, userId: user.id, reason });
  const closed = await sources.reports.closeOpenAgainst(user.id, reportId, at);
  await closeByCascade(sources.log, closed, { step, kind: 'ban', report }, at);
  return stored;
}
