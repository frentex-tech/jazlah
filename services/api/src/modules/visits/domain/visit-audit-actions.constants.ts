/** Audit log entries of the visit schedule (visits.md §5.3, §5.4). */
export const VISIT_AUDIT_ACTIONS = {
  settingsUpdated: 'visits.settings.updated',
  vendorUpdated: 'visits.vendor.updated',
  overrideSet: 'visits.override.set',
  overrideDeleted: 'visits.override.deleted',
} as const;
