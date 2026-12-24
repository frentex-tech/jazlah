import type { AdhaFillStatus } from './adha-fill-status.type';

/** What is booked of a capacity, in carcasses, as the board shows it. */
export type AdhaFill = Readonly<{
  booked: number;
  capacity: number;
  percent: number;
  status: AdhaFillStatus;
}>;
