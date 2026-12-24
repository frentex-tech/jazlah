import type { AdhaCalendarSeason } from './adha-calendar-season.type';

/** Injection token of the AdhaCalendar port. */
export const ADHA_CALENDAR = Symbol('ADHA_CALENDAR');

/**
 * The Eid al-Adha season days and slots as checkout schedules them (#131, adha contract
 * §4.3). Scheduling cannot import the adha module (adha imports scheduling), so the adha
 * module binds this. While it is not bound there is no season: an Adha cart has no day.
 */
export interface AdhaCalendar {
  /** The active season; null while the `adha` flag is off or no season is active. */
  season(): Promise<AdhaCalendarSeason | null>;
  /**
   * A slot's capacity read `FOR SHARE` in the caller's transaction, so a reservation waits
   * for a season save changing it; null when no slot has this id.
   */
  lockSlotCapacity(slotId: string): Promise<number | null>;
}
