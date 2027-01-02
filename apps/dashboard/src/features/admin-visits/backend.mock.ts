// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. The seeds are
// the contract's booking (contract.mock.ts BOOKING) moved to each status of §2, over the two VENDORS. While the `visits`
// flag is off (every flag starts off) the list and the detail answer 404 FEATURE_DISABLED.
// An admin access token ending in «-limited» is answered PERMISSION_DENIED. The platform is the admin-vendors mock's JAZLA.
import { MOCK_PLATFORM } from '../admin-vendors/backend.mock';
import { mockFlags } from '../flags/backend.mock';
import type { VisitsBackend } from './backend';
import { BOOKING as CONTRACT_BOOKING, VENDORS } from './contract.mock';
import type { AdminVisit } from './types';

const BOOKING: AdminVisit = { ...CONTRACT_BOOKING, vendor: { ...CONTRACT_BOOKING.vendor, id: MOCK_PLATFORM.id } };
const WADI: AdminVisit['vendor'] = { id: VENDORS[1]!.vendorId, name: VENDORS[1]!.name, logoUrl: null, isPlatform: false };
/** A Riyadh day and time (UTC+3, no DST) as an instant. */
const riyadh = (date: string, hm: string) => new Date(Date.parse(`${date}T${hm}:00+03:00`)).toISOString();
const NONE = { checkedInAt: null, completedAt: null, cancelledAt: null, noShowAt: null, cancelledBy: null, cancelReason: null, refundHalalas: null, refundStatus: null } as const;
const FREE = { feeHalalas: 0, feeCreditAvailable: false, feeCreditHalalas: 0, feePaid: false, paidWith: null, feePaidAt: null, payment: null } as const;

function b(n: number, date: string, start: string, end: string, extra: Partial<AdminVisit>): AdminVisit {
  return {
    ...structuredClone(BOOKING), ...NONE,
    id: `0b8f3d6c-2a4e-4f1b-8c9d-7e6f5a4b3c${String(n).padStart(2, '0')}`,
    number: `VS-48${String(n).padStart(2, '0')}`,
    customer: { id: crypto.randomUUID(), name: 'محمد العتيبي', phone: `+9665012345${String(n).padStart(2, '0')}` },
    date, start, end, startsAt: riyadh(date, start), endsAt: riyadh(date, end),
    ...extra,
  };
}

function seed(): AdminVisit[] {
  return [
    structuredClone(BOOKING), // booked, the platform, 7 Jan 16:00, 3 visitors, card
    b(1, '2027-01-08', '09:00', '12:00', {
      status: 'pending_payment', customer: { id: crypto.randomUUID(), name: 'سارة الحربي', phone: '+966501234501' }, visitors: 2,
      feePaid: false, paidWith: null, feePaidAt: null, bookedAt: null, createdAt: '2027-01-02T11:00:00.000Z',
      payment: { ...BOOKING.payment!, id: crypto.randomUUID(), status: 'initiated', createdAt: '2027-01-02T11:00:00.000Z', nextAction: { type: 'redirect', redirectUrl: 'https://pay.example/hosted', returnUrl: 'https://api.example/v1/webhooks/payments/geidea/return/visit/x' } },
    }),
    b(2, '2027-01-05', '09:00', '12:00', {
      status: 'checked_in', customer: { id: crypto.randomUUID(), name: 'فهد الدوسري', phone: '+966501234502' }, visitors: 5, paidWith: 'mada', feeCreditHalalas: 0, // AN-3101 took it
      payment: { ...BOOKING.payment!, method: 'mada' }, checkedInAt: '2027-01-05T06:20:00.000Z',
      animals: [
        { id: '5d1e2f3a-4b5c-4d6e-8f70-8192a3b4c5d1', number: 'AN-3101', status: 'deposit_paid', tagNumber: 'SA-1024', agreedPriceHalalas: 185000 },
        { id: '5d1e2f3a-4b5c-4d6e-8f70-8192a3b4c5d2', number: 'AN-3102', status: 'reserved', tagNumber: 'SA-1025', agreedPriceHalalas: 162500 },
      ],
    }),
    b(3, '2027-01-03', '16:00', '19:00', {
      status: 'completed', customer: { id: crypto.randomUUID(), name: 'نورة القحطاني', phone: '+966501234503' }, visitors: 1, feeCreditHalalas: 5000,
      checkedInAt: '2027-01-03T13:10:00.000Z', completedAt: '2027-01-03T21:00:00.000Z',
    }),
    b(4, '2027-01-09', '09:00', '12:00', {
      status: 'cancelled', customer: { id: crypto.randomUUID(), name: 'ماجد الشمري', phone: '+966501234504' }, visitors: 4,
      cancelledBy: 'customer', cancelReason: null, cancelledAt: '2027-01-04T09:00:00.000Z', refundHalalas: 5000, refundStatus: 'pending',
    }),
    b(5, '2027-01-10', '16:00', '19:00', {
      status: 'cancelled', customer: { id: crypto.randomUUID(), name: 'ريم السبيعي', phone: '+966501234505' }, visitors: 10, paidWith: 'wallet', payment: null,
      cancelledBy: 'vendor', cancelReason: 'المزرعة مغلقة للصيانة', cancelledAt: '2027-01-06T08:00:00.000Z', refundHalalas: 5000, refundStatus: 'refunded',
    }),
    b(6, '2027-01-06', '09:00', '12:00', {
      status: 'expired', customer: { id: crypto.randomUUID(), name: 'عبدالله الحربي', phone: '+966501234506' }, visitors: 2,
      feePaid: false, paidWith: null, feePaidAt: null, bookedAt: null, refundHalalas: 0, refundStatus: null, createdAt: '2027-01-02T12:00:00.000Z',
      payment: { ...BOOKING.payment!, id: crypto.randomUUID(), status: 'failed', createdAt: '2027-01-02T12:00:00.000Z' },
    }),
    b(7, '2027-01-04', '09:00', '12:00', {
      ...FREE, status: 'no_show', vendor: WADI, customer: { id: crypto.randomUUID(), name: null, phone: '+966501234507' }, visitors: 3, noShowAt: '2027-01-05T21:00:00.000Z',
    }),
    b(8, '2027-01-11', '09:00', '12:00', {
      ...FREE, status: 'booked', vendor: WADI, customer: { id: crypto.randomUUID(), name: 'خالد بن عبدالرحمن بن سعود المطيري', phone: '+966501234508' }, visitors: 6,
    }),
  ];
}

const g = globalThis as { __adminVisits?: AdminVisit[] };
const state = () => (g.__adminVisits ??= seed());

const PAGE = 5;
const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const notFound = { ok: false, code: 'NOT_FOUND', status: 404 } as const;
const disabled = { ok: false, code: 'FEATURE_DISABLED', status: 404, details: { feature: 'visits' } } as const;
const limited = (token: string) => token.endsWith('-limited');
/** Flag first (404 FEATURE_DISABLED), then the area (403): null when the call may go on. */
async function guard(token: string) {
  const f = await mockFlags.flags('ar');
  if (!f.ok || !f.data.visits) return disabled;
  return limited(token) ? denied : null;
}

export const mockVisits: VisitsBackend = {
  async list(token, _l, { vendorId, status, from, to, cursor }) {
    const refused = await guard(token);
    if (refused) return refused;
    const rows = state()
      .filter((v) => (!vendorId || v.vendor.id === vendorId) && (!status || v.status === status) && (!from || v.date >= from) && (!to || v.date <= to))
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id));
    const start = cursor ? Number(cursor) : 0;
    if (!Number.isInteger(start) || start < 0) return { ok: false, code: 'VALIDATION_FAILED', status: 400, details: [{ field: 'cursor' }] };
    return { ok: true, data: { items: structuredClone(rows.slice(start, start + PAGE)), nextCursor: start + PAGE < rows.length ? String(start + PAGE) : null } };
  },
  async get(token, _l, id) {
    const refused = await guard(token);
    if (refused) return refused;
    const v = state().find((x) => x.id === id);
    return v ? { ok: true, data: structuredClone(v) } : notFound;
  },
};
