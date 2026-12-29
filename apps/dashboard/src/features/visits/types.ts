// The visits and animals shapes from the generated client (#166, #167).
import type { Schemas } from '@/api/client';

export type Weekday = Schemas['VisitWeekdayOverrideResponseDto']['weekday'];
export type VisitStatus = Schemas['VisitBookingStatus'];
export type VendorVisitAction = Schemas['VisitBookingVendorAction'];
export type AnimalStatus = Schemas['ReservedAnimalStatus'];
export type VisitBooking = Schemas['VendorVisitBookingResponseDto'];
export type Calendar = Schemas['VendorVisitCalendarResponseDto'];
export type CalendarDay = Schemas['VisitCalendarDayResponseDto'];
export type Slot = Schemas['VisitSlotDto'];
export type DayRule = Schemas['VisitOverrideDto'];
export type Overrides = Schemas['VendorVisitOverridesResponseDto'];
export type VisitSettings = Schemas['VendorVisitSettingsResponseDto'];
export type VisitSettingsWrite = Schemas['UpdateVendorVisitSettingsDto'];
export type VendorAnimal = Schemas['VendorReservedAnimalResponseDto'];
export type AnimalProduct = Schemas['VendorAnimalProductResponseDto'];
export type Page<T> = { items: T[]; nextCursor: string | null };

export type BookingQuery = { from?: string; to?: string; status?: VisitStatus[]; cursor?: string };

/** visits.md §3.6 weekday order on the wire; the calendar shows the week from Saturday (lib/calendar). */
export const WEEKDAYS: readonly Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
/** The statuses the vendor list can filter on (§5.3: the vendor never sees pending_payment or expired). */
export const VENDOR_STATUSES = ['booked', 'checked_in', 'completed', 'cancelled', 'no_show'] as const satisfies readonly VisitStatus[];
