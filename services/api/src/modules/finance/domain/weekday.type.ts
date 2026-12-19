import type { WEEKDAYS } from './weekdays.constants';

/** A day of the week (WEEKDAYS), as the payout day is set. */
export type Weekday = (typeof WEEKDAYS)[number];
