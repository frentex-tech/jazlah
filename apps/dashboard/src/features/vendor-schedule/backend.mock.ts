// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts.
import type { ApiResult } from '@/lib/auth/panel-session';
import { addDays, riyadhToday } from '@/lib/date';
import type { ScheduleBackend } from './backend';
import type { Schedule, ScheduleWeek } from './types';

const HORIZON = 14;
const MAX = 40;
/** Orders booked by offset from today. */
const BOOKED: Record<number, number> = { 0: 6, 1: 3, 2: 1, 4: 2 };

type State = { week: ScheduleWeek; days: Map<string, boolean> };
const g = globalThis as { __vendorSchedule?: State };
const state: State = (g.__vendorSchedule ??= { week: { closedWeekdays: [5], ordersPerDay: null }, days: new Map() });

const invalid = (field: string, constraint: string) => ({ ok: false, code: 'VALIDATION_FAILED', status: 400, details: [{ field, constraints: [constraint] }] }) as const;
const openInWeek = (date: string) => !state.week.closedWeekdays.includes(new Date(`${date}T00:00:00Z`).getUTCDay());

function schedule(): ApiResult<Schedule> {
  const today = riyadhToday();
  return {
    ok: true,
    data: {
      closedWeekdays: [...state.week.closedWeekdays],
      ordersPerDay: state.week.ordersPerDay,
      maxOrdersPerDay: MAX,
      days: Array.from({ length: HORIZON }, (_, n) => {
        const date = addDays(today, n);
        const isOpen = state.days.get(date) ?? openInWeek(date);
        return { date, isOpen, isException: isOpen !== openInWeek(date), platformClosed: n === 9 ? ('both' as const) : null, ordersBooked: BOOKED[n] ?? 0, ordersLimit: state.week.ordersPerDay ?? MAX };
      }),
    },
  };
}

export const mockSchedule: ScheduleBackend = {
  async get() {
    return schedule();
  },
  async setWeek(_token, _lang, week) {
    if ((week.ordersPerDay ?? 0) > MAX) return invalid('ordersPerDay', 'max');
    state.week = { closedWeekdays: [...week.closedWeekdays].sort(), ordersPerDay: week.ordersPerDay };
    return schedule();
  },
  async setDay(_token, _lang, date, isOpen) {
    const today = riyadhToday();
    if (date < today || date >= addDays(today, HORIZON)) return invalid('date', 'withinHorizon');
    if (isOpen === openInWeek(date)) state.days.delete(date);
    else state.days.set(date, isOpen);
    return schedule();
  },
};
