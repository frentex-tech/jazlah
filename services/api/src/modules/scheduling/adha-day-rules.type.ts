import type { CalendarDate } from '@common/time/calendar-date.type';
import type { CutoffRule } from '@modules/settings';
import type { AdhaCalendarSeason } from './adha-calendar-season.type';
import type { AdhaDemand } from './adha-demand.type';

/** Everything the season days of an Adha cart are decided from (#131): the moment, the season, the vendor's bookings, the cart. */
export type AdhaDayRules = Readonly<{
  /** Today in Riyadh. */
  today: CalendarDate;
  /** Minutes since midnight in Riyadh, now. */
  minuteOfDay: number;
  method: 'delivery' | 'pickup';
  /** `cutoffs.adha` of the operations settings. */
  cutoff: CutoffRule;
  season: AdhaCalendarSeason;
  /** Carcasses the vendor has booked by slot id (unpaid orders past their expiry released); a slot missing has none. */
  booked: ReadonlyMap<string, number>;
  demand: AdhaDemand;
}>;
