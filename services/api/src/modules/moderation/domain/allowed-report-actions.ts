import { nextReportStatus } from './next-report-status';
import { REPORT_ACTIONS } from './report-actions.constants';
import type { ReportAction } from './report-action.type';
import type { ReportActionContext } from './report-action-context.type';

/**
 * A report's `allowedActions` now (contract §3.2): the transitions from its status, less a
 * second `warn`, a `ban` of a banned user and a `remove_content` of a post already gone.
 * An open report always keeps `dismiss` or `close`; a closed one has none.
 */
export function allowedReportActions(
  context: ReportActionContext,
): ReportAction[] {
  return REPORT_ACTIONS.filter((action) => {
    if (nextReportStatus(context.status, action) === null) return false;
    if (action === 'warn') return !context.hasWarned;
    if (action === 'ban') return !context.reportedUserBanned;
    if (action === 'remove_content') return context.contextRemovable;
    return true;
  });
}
