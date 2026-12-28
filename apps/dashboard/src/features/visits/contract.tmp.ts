// TEMP (#168 part B): docs/contracts/v11-part5/visits.md's admin shapes, typed by hand because #166 has no OpenAPI yet.
// Before the PR is ready: regenerate src/api/schema.d.ts from API-1's #166 branch, point types.ts at Schemas[...] and
// delete this file. Nothing outside types.ts may import it.

export type Weekday = 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';
export type VisitStatus = 'pending_payment' | 'booked' | 'checked_in' | 'completed' | 'cancelled' | 'no_show' | 'expired';

/** §3.6 slot in a write or a template. */
export interface VisitSlotDto { start: string; end: string; capacity: number }
/** §3.2 */
/** `instructions` (AR/EN, each optional, ≤ 500 chars): being added to visits.md in #166 — check the shape on regen. */
export interface FarmInstructions { ar: string | null; en: string | null }
export interface VisitFarmDto { latitude: number; longitude: number; address: string | null; instructions: FarmInstructions | null; directionsUrl: string }
export interface VisitFarmInput { latitude: number; longitude: number; address: string | null; instructions?: FarmInstructions | null }

/** §5.4 GET/PUT /v1/admin/visits/settings. */
export interface VisitSettingsDto {
  defaultSlots: Record<Weekday, VisitSlotDto[]>;
  maxVisitorsPerBooking: number;
  bookingHorizonDays: number;
  minLeadMinutes: number;
  depositPayHours: number;
}

/** §5.4 GET /v1/admin/visits/vendors row. */
export interface AdminVisitVendorDto {
  vendorId: string;
  name: { ar: string; en: string };
  isPlatform: boolean;
  status: 'active' | 'suspended';
  visitsEnabled: boolean;
  visitFeeHalalas: number;
  feeCreditAvailable: boolean;
  farm: VisitFarmDto | null;
  offered: boolean;
}
export interface AdminVisitVendorPageDto { items: AdminVisitVendorDto[]; nextCursor: string | null }

/** §3.5, answered by PUT /v1/admin/vendors/:id/visits. */
export interface VendorVisitSettingsDto {
  vendorId: string;
  visitsEnabled: boolean;
  visitFeeHalalas: number;
  feeCreditAvailable: boolean;
  farm: VisitFarmDto | null;
  offered: boolean;
}
/** §5.4: only visitsEnabled is required. */
export interface AdminVendorVisitsInput {
  visitsEnabled: boolean;
  visitFeeHalalas?: number;
  feeCreditAvailable?: boolean;
  farm?: VisitFarmInput | null;
}

/** The existing PaymentResponseDto shape (§3.4 `payment`). */
export interface VisitPaymentDto {
  id: string;
  method: string;
  status: string;
  amountHalalas: number;
  nextAction: { redirectUrl?: string } | null;
  createdAt: string;
}

/** §3.4 admin view: the vendor view + `vendor` + `payment`, `allowedActions: []`. */
export interface AdminVisitBookingDto {
  id: string;
  /** e.g. "VS-4821", being added to visits.md in #166. */
  number: string;
  status: VisitStatus;
  vendor: { id: string; name: { ar: string; en: string }; logoUrl: string | null; isPlatform: boolean };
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
  payment: VisitPaymentDto | null;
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
  allowedActions: never[];
}
export interface AdminVisitBookingPageDto { items: AdminVisitBookingDto[]; nextCursor: string | null }
