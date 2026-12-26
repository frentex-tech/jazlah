import { MODERATION_AUDIT } from './moderation-audit-actions.constants';

/** The audit row of the report actions that only touch the report (contract §7). */
export const REPORT_AUDIT = {
  warn: MODERATION_AUDIT.reportWarned,
  close: MODERATION_AUDIT.reportClosed,
  dismiss: MODERATION_AUDIT.reportDismissed,
} as const;
