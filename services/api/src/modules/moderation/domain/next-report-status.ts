import { REPORT_TRANSITIONS } from './report-transitions.constants';
import type { ReportAction } from './report-action.type';
import type { ReportStatus } from './report-status.type';

/** The status an action leads to from `status` (contract §3.2), or null when it doesn't start there. */
export function nextReportStatus(
  status: ReportStatus,
  action: ReportAction,
): ReportStatus | null {
  const { from, to } = REPORT_TRANSITIONS[action];
  return from.includes(status) ? to : null;
}
