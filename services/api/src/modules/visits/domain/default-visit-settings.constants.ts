import type { VisitSettings } from './visit-settings.type';

const MORNING = { startMinute: 540, endMinute: 720, capacity: 20 };
const EVENING = { startMinute: 960, endMinute: 1140, capacity: 20 };

/** The §8 defaults, as the migration seeds them; read when the row is missing. */
export const DEFAULT_VISIT_SETTINGS: VisitSettings = {
  defaultSlots: {
    sun: [MORNING, EVENING],
    mon: [MORNING, EVENING],
    tue: [MORNING, EVENING],
    wed: [MORNING, EVENING],
    thu: [MORNING, EVENING],
    fri: [EVENING],
    sat: [MORNING, EVENING],
  },
  maxVisitorsPerBooking: 10,
  bookingHorizonDays: 30,
  minLeadMinutes: 60,
  depositPayHours: 48,
};
