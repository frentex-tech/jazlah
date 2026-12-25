/** The audit actions of the scheduling module (AuditLogWriter): every change to a vendor's capacity (admin) or schedule (the vendor itself), entity the vendor. */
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
  vendorWeekSet: {
    action: 'scheduling.vendor_schedule.updated',
    entity: 'vendor',
  },
  vendorDaySet: {
    action: 'scheduling.vendor_schedule_day.updated',
    entity: 'vendor',
  },
} as const;
