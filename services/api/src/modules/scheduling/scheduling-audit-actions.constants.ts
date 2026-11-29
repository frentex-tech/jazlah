/** The audit actions of the scheduling module (AuditLogWriter): every admin change to a vendor's capacity, entity the vendor. */
export const SCHEDULING_AUDIT = {
  dailyLimitsSet: {
    action: 'scheduling.vendor_capacity.updated',
    entity: 'vendor',
  },
  dayLimitsSet: {
    action: 'scheduling.day_capacity.updated',
    entity: 'vendor',
  },
  dayLimitsCleared: {
    action: 'scheduling.day_capacity.cleared',
    entity: 'vendor',
  },
} as const;
