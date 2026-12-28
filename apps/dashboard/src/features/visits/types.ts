// Farm visits for the admin (#168 part B), as docs/contracts/v11-part5/visits.md types them. Type-only imports: the
// unit tests run under plain node.
// TEMP: from contract.tmp.ts until #166 ships its OpenAPI; then `Schemas['…']` from '../../api/client.ts'.
import type {
  AdminVendorVisitsInput,
  AdminVisitBookingDto,
  AdminVisitBookingPageDto,
  AdminVisitVendorDto,
  AdminVisitVendorPageDto,
  VendorVisitSettingsDto,
  VisitSettingsDto,
  VisitSlotDto,
  VisitStatus,
  Weekday,
} from './contract.tmp.ts';

export type VisitSettings = VisitSettingsDto;
export type Slot = VisitSlotDto;
export type VisitVendor = AdminVisitVendorDto;
export type VisitVendorPage = AdminVisitVendorPageDto;
export type VendorVisits = VendorVisitSettingsDto;
export type VendorVisitsBody = AdminVendorVisitsInput;
export type AdminVisit = AdminVisitBookingDto;
export type AdminVisitPage = AdminVisitBookingPageDto;
export type Status = VisitStatus;
export type Day = Weekday;

/** §3.6, Sunday first (the Saudi week). */
export const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const satisfies readonly Day[];
/** §2, in the table's order. */
export const STATUSES = ['pending_payment', 'booked', 'checked_in', 'completed', 'cancelled', 'no_show', 'expired'] as const satisfies readonly Status[];

/** §1: the bookings lists answer this (404) while `visits` is off; the settings and the vendor switch stay open. */
export const FEATURE_DISABLED = 'FEATURE_DISABLED';

/** §8 ranges, in the form's order. */
export const SETTINGS = {
  maxVisitorsPerBooking: [1, 50],
  bookingHorizonDays: [1, 90],
  minLeadMinutes: [0, 1440],
  depositPayHours: [1, 168],
} as const;
/** §3.6 slot rules and §8 vendor field ranges. */
export const SLOTS = { max: 8, capacity: [1, 500], stepMinutes: 15 } as const;
export const FEE = { max: 100_000 } as const;
export const FARM = { latitude: [16, 33], longitude: [34, 56], address: [2, 200], instructions: 500 } as const;

/** §3.6: a time on a 15-minute step. */
export const STEP = /^([01]\d|2[0-3]):(00|15|30|45)$/;
/**
 * Why a weekday's slots can't be saved (§3.6: ≤ 8, 15-minute steps, start < end, capacity 1–500, no overlap), with
 * the first bad index; null when they can. The order typed doesn't matter: `sortSlots` puts them in time order before
 * the PUT. An empty list is fine here: in the admin template it means that weekday is closed by default (§5.4).
 */
export function slotsError(slots: Slot[]): { index: number | null; error: 'count' | 'time' | 'order' | 'capacity' | 'overlap' } | null {
  if (slots.length > SLOTS.max) return { index: null, error: 'count' };
  for (const [i, s] of slots.entries()) {
    if (!STEP.test(s.start) || !STEP.test(s.end)) return { index: i, error: 'time' };
    if (s.start >= s.end) return { index: i, error: 'order' };
    if (!Number.isInteger(s.capacity) || s.capacity < SLOTS.capacity[0] || s.capacity > SLOTS.capacity[1]) return { index: i, error: 'capacity' };
  }
  const sorted = slots.map((s, i) => ({ ...s, i })).sort((a, b) => a.start.localeCompare(b.start));
  for (let k = 1; k < sorted.length; k++) if (sorted[k]!.start < sorted[k - 1]!.end) return { index: sorted[k]!.i, error: 'overlap' };
  return null;
}

/** §3.6: the API wants each list in time order. */
export const sortSlots = (slots: Slot[]): Slot[] => [...slots].sort((a, b) => a.start.localeCompare(b.start));
