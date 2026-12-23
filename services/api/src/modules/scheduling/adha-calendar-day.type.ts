import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { CalendarDate } from '@common/time/calendar-date.type';
import type { AdhaCalendarSlot } from './adha-calendar-slot.type';

/** One season day (adha contract §2.2): its name, methods, cooking, allowed cuts and slots. */
export type AdhaCalendarDay = Readonly<{
  date: CalendarDate;
  label: LocalizedText;
  hijriDay: number;
  methods: 'delivery' | 'pickup' | 'both';
  cookingAllowed: boolean;
  /** Catalog cutting style ids. */
  allowedCutIds: readonly string[];
  /** In start order. */
  slots: readonly AdhaCalendarSlot[];
}>;
