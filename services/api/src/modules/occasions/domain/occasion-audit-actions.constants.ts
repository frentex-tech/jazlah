/** Audit log entries of occasion requests (contract §5.2). */
export const OCCASION_AUDIT_ACTIONS = {
  requestQuoted: 'occasions.request.quoted',
  requestRejected: 'occasions.request.rejected',
  settingsUpdated: 'occasions.settings.updated',
} as const;
