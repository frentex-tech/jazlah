import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { CalendarDate } from '@common/time/calendar-date.type';
import type { TimeWindow } from '@modules/settings';
import type { CheckoutSlot } from './checkout-slot.type';
import type { DAY_UNAVAILABLE_REASONS } from './day-unavailable-reasons.constants';

/** One day of the booking horizon (or of the Eid al-Adha season) and whether a cart can be fulfilled on it. */
export type CheckoutDay = Readonly<{
  date: CalendarDate;
  isAvailable: boolean;
  /** Null when available. */
  reason: (typeof DAY_UNAVAILABLE_REASONS)[number] | null;
  /** The window of the day; null when unavailable. A season day's runs from its first slot's start to its last slot's end. */
  window: TimeWindow | null;
  /** A season day's name (#131); null for an ordinary day. */
  label: LocalizedText | null;
  /** A season day's Hijri day of Dhu al-Hijjah; null for an ordinary day. */
  hijriDay: number | null;
  /** A season day's slots for the cart's vendor, full ones too; null for an ordinary day. */
  slots: readonly CheckoutSlot[] | null;
}>;
