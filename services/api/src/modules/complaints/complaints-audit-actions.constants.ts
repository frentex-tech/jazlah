/** What the complaints module writes to the audit log (`action`, with `entity` `complaint`). */
export const COMPLAINTS_AUDIT = {
  resolved: { action: 'complaints.complaint.resolved', entity: 'complaint' },
  rejected: { action: 'complaints.complaint.rejected', entity: 'complaint' },
  assigned: { action: 'complaints.complaint.assigned', entity: 'complaint' },
  prioritised: {
    action: 'complaints.complaint.prioritised',
    entity: 'complaint',
  },
} as const;
