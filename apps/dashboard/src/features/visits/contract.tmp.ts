// TEMP (#168 before #166/#167 OpenAPI): the shapes of docs/contracts/v11-part5/visits.md and animals.md (#1043),
// field for field. Delete once the API PRs merge: types.ts then reads Schemas[...] from the generated client.

export type Weekday = 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';
export type VisitStatus = 'pending_payment' | 'booked' | 'checked_in' | 'completed' | 'cancelled' | 'no_show' | 'expired';
export type VendorVisitAction = 'check_in' | 'no_show' | 'cancel';
export type AnimalStatus = 'reserved' | 'deposit_paid' | 'scheduled' | 'linked_occasion' | 'slaughtered' | 'cancelled';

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

/** animals.md §3.2 (the vendor view of §3.1). */
export type TmpVendorAnimal = {
  id: string;
  number: string;
  status: AnimalStatus;
  bookingId: string;
  product: { id: string; nameAr: string; nameEn: string; imageUrl: string | null };
  size: { id: string; nameAr: string; nameEn: string };
  tagNumber: string;
  weightKg: number | null;
  ageMonths: number | null;
  photo: { id: string; url: string } | null;
  agreedPriceHalalas: number;
  depositHalalas: number;
  visitFeeCreditHalalas: number;
  remainingBeforeFeesHalalas: number;
  depositDueAt: string | null;
  depositPaidWith: 'mada' | 'card' | 'wallet' | null;
  refundStatus: 'pending' | 'refunded' | null;
  occasionRequestId: string | null;
  cancelReason: 'deposit_expired' | 'customer_cancelled' | 'vendor_cancelled' | null;
  cancelNote: string | null;
  registeredAt: string;
  depositPaidAt: string | null;
  scheduledAt: string | null;
  slaughteredAt: string | null;
  cancelledAt: string | null;
  updatedAt: string;
  customer: { id: string; name: string | null; phone: string };
  vendorAllowedActions: 'cancel'[];
  order: { id: string; number: string; status: string; fulfilmentDate: string; expiresAt: string | null } | null;
};

/** animals.md (#1043) `GET /v1/vendor/animals/products`. */
export type TmpAnimalProduct = { id: string; nameAr: string; nameEn: string; sizes: { id: string; nameAr: string; nameEn: string }[] };

export type TmpPage<T> = { items: T[]; nextCursor: string | null };
