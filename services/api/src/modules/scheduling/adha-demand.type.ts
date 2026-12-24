import type { AdhaDemandLine } from './adha-demand-line.type';

/** What an Adha cart or order asks of a season day (#131, adha contract §4.3, §4.4). */
export type AdhaDemand = Readonly<{
  /** Whole carcasses: the sum of the Adha lines' quantities. A slot needs at least this many left. */
  carcasses: number;
  /** The lines whose cut and cooking the day must allow, for a reschedule too (ADH-F3). */
  lines: readonly AdhaDemandLine[];
  /** An admin moving a placed order: `lastBookingDate` does not apply (cut-offs still do). */
  rescheduling: boolean;
}>;
