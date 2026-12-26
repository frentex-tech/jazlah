import type { ModerationStep } from '../domain/moderation-step.type';
import { REPORT_ACTION_KINDS } from '../domain/report-action-kinds.constants';
import { REPORT_ACTIONS } from '../domain/report-actions.constants';
import type { ReportActionEntryResponseDto } from './dto/report-action-entry-response.dto';

/** A step on a report (contract §5.4 `actions`): the report action that wrote it, or `closed_by_cascade`. */
export function toReportActionEntryResponse(
  step: ModerationStep,
): ReportActionEntryResponseDto {
  // A report's steps are its actions' rows or a cascade's (contract §8); nothing else names a report.
  const action =
    REPORT_ACTIONS.find((a) => REPORT_ACTION_KINDS[a] === step.kind) ??
    'closed_by_cascade';
  return {
    action,
    note: step.note,
    at: step.createdAt.toISOString(),
    by: step.actor === null ? null : { ...step.actor },
  };
}
