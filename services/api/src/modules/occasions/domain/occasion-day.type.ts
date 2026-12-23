import type { OccasionDayStatus } from './occasion-day-status.type';

/** A day of the availability list; `remaining` is 0 on a closed or full day. */
export type OccasionDay = Readonly<{
  date: string;
  status: OccasionDayStatus;
  remaining: number;
}>;
