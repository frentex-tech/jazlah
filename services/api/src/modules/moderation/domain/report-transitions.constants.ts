import type { ReportAction } from './report-action.type';
import type { ReportStatus } from './report-status.type';

/** Each report action: the statuses it starts from and the one it leads to (contract §3.2). */
export const REPORT_TRANSITIONS: Readonly<
  Record<ReportAction, { from: readonly ReportStatus[]; to: ReportStatus }>
> = {
  remove_content: { from: ['open', 'in_review'], to: 'in_review' },
  warn: { from: ['open', 'in_review'], to: 'in_review' },
  ban: { from: ['open', 'in_review'], to: 'actioned' },
  close: { from: ['in_review'], to: 'actioned' },
  dismiss: { from: ['open'], to: 'dismissed' },
};
