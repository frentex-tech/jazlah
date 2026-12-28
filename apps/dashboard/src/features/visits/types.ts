// The visits shapes. Animals come from the generated client (#167); the visits ones are TEMP from contract.tmp.ts until
// #166's OpenAPI has them (then Schemas[...]).
import type { Schemas } from '@/api/client';
import type {
  TmpBooking, TmpCalendar, TmpCalendarDay, TmpDayRule, TmpOverrides, TmpPage, TmpSlot, TmpVisitSettings, TmpVisitSettingsWrite, VisitStatus, Weekday,
} from './contract.tmp';

export type { VendorVisitAction, VisitStatus, Weekday } from './contract.tmp';
export type AnimalStatus = Schemas['ReservedAnimalStatus'];
export type VisitBooking = TmpBooking;
export type Calendar = TmpCalendar;
export type CalendarDay = TmpCalendarDay;
export type Slot = TmpSlot;
export type DayRule = TmpDayRule;
export type Overrides = TmpOverrides;
export type VisitSettings = TmpVisitSettings;
export type VisitSettingsWrite = TmpVisitSettingsWrite;
export type VendorAnimal = Schemas['VendorReservedAnimalResponseDto'];
export type AnimalProduct = Schemas['VendorAnimalProductResponseDto'];
export type Page<T> = TmpPage<T>;

export type BookingQuery = { from?: string; to?: string; status?: VisitStatus[]; cursor?: string };

/** visits.md §3.6 weekday order on the wire; the calendar shows the week from Saturday (lib/calendar). */
export const WEEKDAYS: readonly Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
/** The statuses the vendor list can filter on (§5.3: the vendor never sees pending_payment or expired). */
export const VENDOR_STATUSES = ['booked', 'checked_in', 'completed', 'cancelled', 'no_show'] as const satisfies readonly VisitStatus[];
