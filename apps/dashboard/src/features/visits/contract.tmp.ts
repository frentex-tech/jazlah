// TEMP (#168 before #166/#167 OpenAPI): the shapes of docs/contracts/v11-part5/visits.md and animals.md (#1043),
// field for field. Delete once the API PRs merge: types.ts then reads Schemas[...] from the generated client.

export type Weekday = 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';
export type VisitStatus = 'pending_payment' | 'booked' | 'checked_in' | 'completed' | 'cancelled' | 'no_show' | 'expired';
export type VendorVisitAction = 'check_in' | 'no_show' | 'cancel';
import type { Schemas } from '@/api/client';
export type AnimalStatus = Schemas['ReservedAnimalStatus'];

/** visits.md §3.4, the vendor view, with animals.md §4.5 `animals` on the detail only. */
export type TmpBooking = {
  id: string;
  /** «VS-4821» (manager, 2026-12-28; API-1 adds it to visits.md): on list items and the detail. */
  number: string;
  status: VisitStatus;
  customer: { id: string; name: string | null; phone: string };
  date: string;
  start: string;
  end: string;
  startsAt: string;
  endsAt: string;
  visitors: number;
  feeHalalas: number;
  feeCreditAvailable: boolean;
  feeCreditHalalas: number;
  feePaid: boolean;
  paidWith: 'mada' | 'card' | 'wallet' | null;
  feePaidAt: string | null;
  cancelledBy: 'customer' | 'vendor' | null;
  cancelReason: string | null;
  refundHalalas: number | null;
  refundStatus: 'pending' | 'refunded' | null;
  bookedAt: string | null;
  checkedInAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  noShowAt: string | null;
  createdAt: string;
  allowedActions: VendorVisitAction[];
  animals?: { id: string; number: string; status: AnimalStatus; tagNumber: string; agreedPriceHalalas: number }[];
};

export type TmpSlot = { start: string; end: string; capacity: number };
/** visits.md §5.3 calendar. */
export type TmpCalendarDay = { date: string; source: 'date' | 'weekday' | 'default'; closed: boolean; slots: (TmpSlot & { booked: number; remaining: number })[]; keptBookings: number; bookings: number };
export type TmpCalendar = { days: TmpCalendarDay[] };

/** visits.md §3.6. */
export type TmpDayRule = { closed: boolean; slots: TmpSlot[] };
export type TmpOverrides = {
  weekdays: (TmpDayRule & { weekday: Weekday })[];
  dates: (TmpDayRule & { date: string; keptBookings: number })[];
  defaults: Record<Weekday, TmpSlot[]>;
};

/** `instructions` (manager, 2026-12-28; API-1 adds it to visits.md): null when unset, either side may be null. */
export type TmpFarm = { latitude: number; longitude: number; address: string; instructions: { ar: string | null; en: string | null } | null };
/** visits.md §3.5. */
export type TmpVisitSettings = { vendorId: string; visitsEnabled: boolean; visitFeeHalalas: number; feeCreditAvailable: boolean; farm: (TmpFarm & { directionsUrl: string }) | null; offered: boolean };
export type TmpVisitSettingsWrite = { visitFeeHalalas: number; feeCreditAvailable: boolean; farm: TmpFarm | null };

export type TmpPage<T> = { items: T[]; nextCursor: string | null };
