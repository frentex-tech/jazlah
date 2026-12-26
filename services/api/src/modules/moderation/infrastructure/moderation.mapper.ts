import type {
  FeedModerationActionLog as StepRow,
  FeedReport as ReportRow,
} from '@infra/database/generated/prisma/client';
import type { CustomerFeedBan } from '@modules/users';
import type { AdminFeedReport } from '../domain/admin-feed-report.type';
import type { FeedBanState } from '../domain/feed-ban-state.type';
import type { FeedReport } from '../domain/feed-report.type';
import type { ModerationStep } from '../domain/moderation-step.type';
import { FEED_POST_TYPE_SCHEMA } from './feed-post-type.schema';
import { MODERATION_SUBJECT_TYPE_SCHEMA } from './moderation-subject-type.schema';

const named = (id: string, names: ReadonlyMap<string, string>) => ({
  id,
  name: names.get(id) ?? null,
});

/** Rows of the moderation tables, and the users' ban columns, as domain values. */
export class ModerationMapper {
  static toReport(row: ReportRow): FeedReport {
    return {
      id: row.id,
      number: row.number,
      reporterId: row.reporterId,
      targetType: row.targetType,
      targetId: row.targetId,
      reportedUserId: row.reportedUserId,
      reason: row.reason,
      note: row.note,
      status: row.status,
      context: {
        type: FEED_POST_TYPE_SCHEMA.parse(row.contextType),
        id: row.contextId,
      },
      contextTitle: row.contextTitle,
      closedAt: row.closedAt,
      createdAt: row.createdAt,
    };
  }

  /** `names`: the customers' names; `banned`: the reported users banned now. */
  static toAdminReport(
    report: FeedReport,
    names: ReadonlyMap<string, string>,
    banned: ReadonlySet<string>,
  ): AdminFeedReport {
    return {
      ...report,
      reporter: named(report.reporterId, names),
      reportedUser: {
        ...named(report.reportedUserId, names),
        feedBanned: banned.has(report.reportedUserId),
      },
    };
  }

  /** `staffNames`: the actors' names. */
  static toStep(
    row: StepRow,
    staffNames: ReadonlyMap<string, string>,
  ): ModerationStep {
    return {
      id: row.id,
      kind: row.action,
      reportId: row.reportId,
      subjectType: MODERATION_SUBJECT_TYPE_SCHEMA.parse(row.subjectType),
      subjectId: row.subjectId,
      causedById: row.causedById,
      actor: row.actorId === null ? null : named(row.actorId, staffNames),
      note: row.note,
      createdAt: row.createdAt,
    };
  }

  /** `names`: the customers' and the banning staff members' names. */
  static toBanState(
    ban: CustomerFeedBan,
    names: ReadonlyMap<string, string>,
  ): FeedBanState {
    return {
      id: ban.id,
      name: names.get(ban.id) ?? null,
      phone: ban.phone,
      isFeedSeller: ban.isFeedSeller,
      feedBanned: ban.feedBanned,
      feedBannedAt: ban.feedBannedAt,
      feedBanReason: ban.feedBanReason,
      bannedBy:
        ban.feedBannedBy === null ? null : named(ban.feedBannedBy, names),
      reportId: ban.feedBanReportId,
    };
  }
}
