import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { allowedReportActions } from './allowed-report-actions';
import { REPORT_TRANSITIONS } from './report-transitions.constants';
import type { ReportAction } from './report-action.type';
import type { ReportActionContext } from './report-action-context.type';
import type { ReportStatus } from './report-status.type';

/** The status `action` leads to; REPORT_ACTION_NOT_ALLOWED `{ status, action }` when it isn't in `allowedActions`. */
export function assertReportAction(
  context: ReportActionContext,
  action: ReportAction,
): ReportStatus {
  if (!allowedReportActions(context).includes(action)) {
    throw new AppError(ErrorCode.REPORT_ACTION_NOT_ALLOWED, {
      details: { status: context.status, action },
    });
  }
  return REPORT_TRANSITIONS[action].to;
}
