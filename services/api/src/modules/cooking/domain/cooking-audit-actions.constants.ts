/** The audit actions of the cooking module (AuditLogWriter), on entity `cooking_job` (contract kitchens.md §5.7). */
export const COOKING_AUDIT = {
  jobAssigned: { action: 'kitchens.job.assigned', entity: 'cooking_job' },
  jobReassigned: { action: 'kitchens.job.reassigned', entity: 'cooking_job' },
  jobMeatSent: { action: 'kitchens.job.meat_sent', entity: 'cooking_job' },
  jobRescheduled: { action: 'kitchens.job.rescheduled', entity: 'cooking_job' },
} as const;
