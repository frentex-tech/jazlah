import { formatReportNumber } from '../domain/format-report-number';
import type { FeedReport } from '../domain/feed-report.type';
import type { ModerationStep } from '../domain/moderation-step.type';
import type { ModerationActionLog } from '../domain/ports/moderation-action-log.port';

/**
 * A `closed_by_cascade` row for each report a ban or removal closed (contract §3.2),
 * pointing at the step that caused it, with the cause as its note (`ban #2050`, `remove`).
 * No audit row and no notice.
 */
export async function closeByCascade(
  log: Pick<ModerationActionLog, 'append'>,
  closedIds: readonly string[],
  cause: Readonly<{
    step: ModerationStep;
    kind: 'ban' | 'remove';
    report: FeedReport | null;
  }>,
  at: Date,
): Promise<void> {
  const note =
    cause.report === null
      ? cause.kind
      : `${cause.kind} ${formatReportNumber(cause.report.number)}`;
  for (const id of closedIds)
    await log.append({
      kind: 'closed_by_cascade',
      reportId: id,
      subjectType: 'feed_report',
      subjectId: id,
      causedById: cause.step.id,
      actorId: null,
      note,
      at,
    });
}
