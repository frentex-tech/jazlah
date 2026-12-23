import type { AdhaCalendarDay } from './adha-calendar-day.type';
import type { AdhaDayRules } from './adha-day-rules.type';

/** Season fixtures for scheduling's Adha unit tests (excluded from the build). */
export const CUT_A = 'cut-a';
export const CUT_B = 'cut-b';

export function seasonDay(
  date: string,
  changes: Partial<AdhaCalendarDay> = {},
): AdhaCalendarDay {
  return {
    date,
    label: { ar: 'يوم العيد', en: 'Eid day' },
    hijriDay: 10,
    methods: 'both',
    cookingAllowed: false,
    allowedCutIds: [CUT_A],
    slots: [
      { id: `${date}-am`, start: '07:00', end: '11:00', capacity: 30 },
      { id: `${date}-pm`, start: '13:00', end: '17:00', capacity: 20 },
    ],
    ...changes,
  };
}

/** Today 2027-05-10 at 09:00 in Riyadh, no lead day, booking open to 2027-05-15. */
export function adhaRules(changes: Partial<AdhaDayRules> = {}): AdhaDayRules {
  return {
    today: '2027-05-10',
    minuteOfDay: 540,
    method: 'delivery',
    cutoff: { time: null, leadDays: 0 },
    season: {
      lastBookingDate: '2027-05-15',
      days: [seasonDay('2027-05-16')],
    },
    booked: new Map(),
    demand: {
      carcasses: 1,
      lines: [{ lineId: 'l1', cuttingStyleId: CUT_A, cooked: false }],
      rescheduling: false,
    },
    ...changes,
  };
}
