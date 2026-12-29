// docs/contracts/v11-part5/visits.md's admin JSON (§5.4, §3.4, §3.5), verbatim where the contract gives it: the mock's
// seeds (backend.mock.ts) and the contract suite's stub replies. Type-only imports.
import type { AdminVisit, VendorVisits, VisitSettings, VisitVendor } from './types.ts';

const TWO = [{ start: '09:00', end: '12:00', capacity: 20 }, { start: '16:00', end: '19:00', capacity: 20 }];
/** `phone` is null in every admin view (§3.2). */
const FARM = { latitude: 24.7136, longitude: 46.6753, address: 'مزرعة الخير، طريق الثمامة، الرياض', instructions: { ar: 'ادخل من البوابة الشمالية واتصل عند الوصول', en: 'Use the north gate and call on arrival' }, phone: null, directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=24.7136,46.6753' };

/** §5.4 GET /v1/admin/visits/settings (the migration's seed, §8). */
export const SETTINGS: VisitSettings = {
  defaultSlots: { sun: TWO, mon: TWO, tue: TWO, wed: TWO, thu: TWO, fri: [{ start: '16:00', end: '19:00', capacity: 20 }], sat: TWO },
  maxVisitorsPerBooking: 10,
  bookingHorizonDays: 30,
  minLeadMinutes: 60,
  depositPayHours: 48,
};

/** §5.4 GET /v1/admin/visits/vendors: the contract's platform row, plus a partner that is off (not in the contract). */
export const VENDORS: VisitVendor[] = [
  { vendorId: '6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060', name: { ar: 'جزلة', en: 'Jazlah' }, isPlatform: true, status: 'active', visitsEnabled: true, visitFeeHalalas: 5000, feeCreditAvailable: true, farm: FARM, offered: true },
  { vendorId: '7a2d3b9f-5c2e-4d4f-8b88-2e3f40516171', name: { ar: 'مزرعة الوادي', en: 'Al Wadi Farm' }, isPlatform: false, status: 'active', visitsEnabled: false, visitFeeHalalas: 0, feeCreditAvailable: false, farm: null, offered: false },
];

/** §3.5, what PUT /v1/admin/vendors/:id/visits answers for the platform row. */
export const VENDOR_SETTINGS: VendorVisits = { vendorId: VENDORS[0]!.vendorId, visitsEnabled: true, visitFeeHalalas: 5000, feeCreditAvailable: true, farm: FARM, offered: true };

/** §3.4 admin view: the vendor-view example plus `vendor` and `payment`, `allowedActions: []`. */
export const BOOKING: AdminVisit = {
  id: '0b8f3d6c-2a4e-4f1b-8c9d-7e6f5a4b3c21',
  number: 'VS-4821',
  status: 'booked',
  vendor: { id: '6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060', name: { ar: 'جزلة', en: 'Jazlah' }, logoUrl: 'https://cdn.jazla-sa.com/vendors/6f1c2a8e/logo.png', isPlatform: true },
  customer: { id: '3c2b1a09-8f7e-4d6c-5b4a-392817160504', name: 'محمد العتيبي', phone: '+966501234567' },
  date: '2027-01-07',
  start: '16:00',
  end: '19:00',
  startsAt: '2027-01-07T13:00:00.000Z',
  endsAt: '2027-01-07T16:00:00.000Z',
  visitors: 3,
  feeHalalas: 5000,
  feeCreditAvailable: true,
  feeCreditHalalas: 0,
  feePaid: true,
  paidWith: 'card',
  feePaidAt: '2027-01-02T10:01:12.000Z',
  payment: { id: '9a1b2c3d-5e6f-4a7b-8c9d-0e1f2a3b4c5d', method: 'card', status: 'captured', amountHalalas: 5000, nextAction: null, createdAt: '2027-01-02T10:00:05.000Z' },
  cancelledBy: null,
  cancelReason: null,
  refundHalalas: null,
  refundStatus: null,
  bookedAt: '2027-01-02T10:01:12.000Z',
  checkedInAt: null,
  completedAt: null,
  cancelledAt: null,
  noShowAt: null,
  createdAt: '2027-01-02T10:00:05.000Z',
  allowedActions: [],
};
