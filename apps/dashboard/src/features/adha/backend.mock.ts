// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. The JSON below is
// docs/contracts/v11-part3/adha.md's (its elided ids written out as uuids). There is no season until the first PUT (GET answers NOT_FOUND, §2.1);
// the board answers §5.1's example once a season exists. While the `adha` flag is off (every flag starts off) every
// route answers 404 FEATURE_DISABLED (§1). An admin access token ending in «-limited» is answered PERMISSION_DENIED.
import type { ApiResult } from '@/lib/auth/panel-session';
import { csvOf } from '@/lib/csv';
import { riyadhToday } from '@/lib/date';
import { mockFlags } from '../flags/backend.mock';
import type { AdhaBackend } from './backend';
import { seasonIssues } from './rules.mock';
import type { Board, DayExport, Season } from './types';

// ——— The contract's JSON (§5.1, §5.2) ———

const BOARD: Board = {
  "hijriYear": 1448,
  "phase": "direct",
  "thresholds": { "almostFullPercent": 80 },
  "vendorCount": 2,
  "days": [
    {
      "date": "2027-05-16",
      "label": { "ar": "يوم العيد", "en": "Eid day" },
      "hijriDay": 10,
      "booked": 88, "capacity": 100, "percent": 88, "status": "almost_full",
      "slots": [
        {
          "id": "a1b2c3d4-0000-4000-8000-000000000001", "start": "07:00", "end": "11:00",
          "booked": 60, "capacity": 60, "percent": 100, "status": "full",
          "byMeatType": [
            { "meatTypeId": "11111111-1111-4111-8111-111111111111", "name": { "ar": "نعيمي", "en": "Naeemi" }, "count": 52 },
            { "meatTypeId": "22222222-2222-4222-8222-222222222222", "name": { "ar": "حاشي", "en": "Young camel" }, "count": 8 }
          ]
        },
        {
          "id": "a1b2c3d4-0000-4000-8000-000000000002", "start": "13:00", "end": "17:00",
          "booked": 28, "capacity": 40, "percent": 70, "status": "available",
          "byMeatType": [{ "meatTypeId": "11111111-1111-4111-8111-111111111111", "name": { "ar": "نعيمي", "en": "Naeemi" }, "count": 28 }]
        }
      ],
      "vendors": [
        { "vendorId": "7e1f2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b", "name": "ملحمة الريان", "booked": 38, "capacity": 50, "percent": 76, "status": "available" },
        { "vendorId": "8a2b3c4d-5e6f-4a7b-9c8d-1e2f3a4b5c6d", "name": "جزلة", "booked": 50, "capacity": 50, "percent": 100, "status": "full" }
      ]
    }
  ]
};

const EXPORT: DayExport = { "fileName": "jazlah-adha-2027-05-16.csv", "content": "…" };

/** §2.1's cuts: every active cutting style the picker offers. */
const CUTS = [
  { id: '0b8e1d52-7c41-4a3e-9f10-2a6b5c4d3e21', name: { ar: 'أرباع', en: 'Quarters' } },
  { id: '5d2c9a10-1e3f-4b6a-8c7d-9e0f1a2b3c4d', name: { ar: 'تفصيل ثلاجة', en: 'Fridge cut' } },
  { id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d', name: { ar: 'مفروم', en: 'Minced' } },
];
/** §2.1's day labels by offset to `eidDate`. */
const LABELS = [
  { ar: 'يوم العيد', en: 'Eid day' },
  { ar: 'أول أيام التشريق', en: '1st day of Tashreeq' },
  { ar: 'ثاني أيام التشريق', en: '2nd day of Tashreeq' },
  { ar: 'ثالث أيام التشريق', en: '3rd day of Tashreeq' },
];
const UPDATED_BY = { id: 'c0ffee00-1111-4222-8333-444455556666', name: 'سارة' };

const g = globalThis as { __adha?: { season: Omit<Season, 'phase'> | null } };
function initialSeason(): Omit<Season, 'phase'> | null {
  if (process.env.DASHBOARD_DIALOG_FIXTURES !== '1') return null;
  const day = BOARD.days[0]!;
  return {
    id: '6f1c2a8e-3b4d-4e5f-9a0b-1c2d3e4f5a6b', hijriYear: BOARD.hijriYear, isActive: false,
    bookingOpensAt: '2027-04-25T21:00:00.000Z', earlyBookingEndsAt: '2027-05-05T20:59:59.000Z',
    lastBookingDate: '2027-05-15', eidDate: day.date, cancelUntilHoursBefore: 48,
    days: [{
      date: day.date, label: LABELS[0]!, hijriDay: 10, methods: 'both', cookingAllowed: false,
      allowedCuts: [CUTS[0]!], capacity: day.capacity,
      slots: day.slots.map(({ id, start, end, capacity }) => ({ id, start, end, capacity })),
    }],
    updatedAt: new Date().toISOString(), updatedBy: UPDATED_BY,
  };
}
const state = () => (g.__adha ??= { season: initialSeason() });

const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const notFound = { ok: false, code: 'NOT_FOUND', status: 404 } as const;
const disabled = { ok: false, code: 'FEATURE_DISABLED', status: 404, details: { feature: 'adha' } } as const;
/** Flag first (404 FEATURE_DISABLED), then the area (403): null when the call may go on. */
async function guard(token: string) {
  const f = await mockFlags.flags('ar');
  if (!f.ok || !f.data.adha) return disabled;
  return token.endsWith('-limited') ? denied : null;
}

/** §2.3's phase, computed on every read. */
function withPhase(s: Omit<Season, 'phase'>): Season {
  const now = Date.now();
  const phase = !s.isActive || now < Date.parse(s.bookingOpensAt) ? 'closed'
    : s.earlyBookingEndsAt && now < Date.parse(s.earlyBookingEndsAt) ? 'early'
    : riyadhToday() <= s.lastBookingDate ? 'direct' : 'closed';
  return { ...s, phase };
}
const answer = (): ApiResult<Season> => {
  const s = state().season;
  return s ? { ok: true, data: withPhase(s) } : notFound;
};

export const mockAdha: AdhaBackend = {
  async season(token) {
    return (await guard(token)) ?? answer();
  },
  async replace(token, _l, body) {
    const refused = await guard(token);
    if (refused) return refused;
    const prev = state().season;
    const issues = seasonIssues(body, { today: riyadhToday(), savedDates: prev?.days.map((d) => d.date) ?? [], cutIds: CUTS.map((c) => c.id) });
    if (issues.length) return { ok: false, code: 'VALIDATION_FAILED', status: 400, details: issues };
    if (prev?.isActive && !body.days.length) return { ok: false, code: 'ADHA_SEASON_EMPTIED', status: 409 };
    const days = [...body.days].sort((a, b) => a.date.localeCompare(b.date)).map((d) => {
      const offset = (Date.parse(d.date) - Date.parse(body.eidDate)) / 86_400_000;
      const kept = prev?.days.find((x) => x.date === d.date)?.slots ?? [];
      const slots = [...d.slots].sort((a, b) => a.start.localeCompare(b.start)).map((s) => ({ id: kept.find((k) => k.start === s.start)?.id ?? crypto.randomUUID(), ...s }));
      return {
        date: d.date, label: LABELS[offset]!, hijriDay: 10 + offset, methods: d.methods, cookingAllowed: d.cookingAllowed,
        allowedCuts: d.allowedCutIds.map((id) => CUTS.find((c) => c.id === id)!), slots, capacity: slots.reduce((n, s) => n + s.capacity, 0),
      };
    });
    state().season = {
      id: prev?.id ?? '6f1c2a8e-3b4d-4e5f-9a0b-1c2d3e4f5a6b', hijriYear: body.hijriYear, isActive: prev?.isActive ?? false,
      bookingOpensAt: body.bookingOpensAt, earlyBookingEndsAt: body.earlyBookingEndsAt, lastBookingDate: body.lastBookingDate, eidDate: body.eidDate,
      cancelUntilHoursBefore: body.cancelUntilHoursBefore, days, updatedAt: new Date().toISOString(), updatedBy: UPDATED_BY,
    };
    return answer();
  },
  async activate(token) {
    const refused = await guard(token);
    if (refused) return refused;
    const s = state().season;
    if (!s) return notFound;
    if (!s.days.length || s.days.some((d) => !d.slots.length)) return { ok: false, code: 'ADHA_SEASON_NO_DAYS', status: 409 };
    if (s.days.at(-1)!.date < riyadhToday()) return { ok: false, code: 'ADHA_SEASON_ENDED', status: 409 };
    if (!s.isActive) Object.assign(s, { isActive: true, updatedAt: new Date().toISOString() });
    return answer();
  },
  async deactivate(token) {
    const refused = await guard(token);
    if (refused) return refused;
    const s = state().season;
    if (!s) return notFound;
    if (s.isActive) Object.assign(s, { isActive: false, updatedAt: new Date().toISOString() });
    return answer();
  },
  async cuttingStyles(token) {
    return (await guard(token)) ?? { ok: true, data: { items: CUTS } };
  },
  async board(token, _l, { vendorId }) {
    const refused = await guard(token);
    if (refused) return refused;
    if (!state().season) return notFound;
    if (!vendorId) return { ok: true, data: BOARD };
    // shortcut: one vendor's day figures are its row; the mock doesn't split the slots per vendor (the API does, §5.1).
    const days = BOARD.days.map((d) => {
      const v = d.vendors.find((x) => x.vendorId === vendorId);
      return v ? { ...d, booked: v.booked, capacity: v.capacity, percent: v.percent, status: v.status, vendors: [v] } : { ...d, vendors: [] };
    });
    return { ok: true, data: { ...BOARD, vendorCount: 1, days } };
  },
  async exportDay(token, _l, date, { vendorId, lang = 'ar' }) {
    const refused = await guard(token);
    if (refused) return refused;
    const day = state().season?.days.find((d) => d.date === date);
    if (!day) return notFound;
    const ar = lang === 'ar';
    const head = ar
      ? ['رقم الطلب', 'المتجر', 'العميل', 'الجوال', 'المنتج', 'الحجم', 'الكمية', 'التقطيع', 'الطريقة', 'الفترة', 'العنوان', 'ملاحظات', 'حالة الدفع']
      : ['Order number', 'Store', 'Customer', 'Phone', 'Product', 'Size', 'Quantity', 'Cutting', 'Method', 'Slot', 'Address', 'Notes', 'Payment status'];
    const slot = day.slots[0];
    const rows = slot
      ? [['JZ-270510-0042', 'ملحمة الريان', 'خالد العتيبي', '+966500000001', ar ? 'خروف نعيمي' : 'Naeemi sheep', 'كبير', 1, ar ? 'أرباع' : 'Quarters', ar ? 'توصيل' : 'Delivery', `${slot.start}–${slot.end}`, 'الرياض، الملقا', '', ar ? 'مدفوع' : 'Paid']]
      : [];
    const drop = (r: (string | number)[]) => (vendorId ? r.filter((_, i) => i !== 1) : r); // «المتجر» only without vendorId
    return { ok: true, data: { ...EXPORT, fileName: `jazlah-adha-${date}${vendorId ? `-${vendorId.slice(0, 8)}` : ''}.csv`, content: csvOf([drop(head), ...rows.map(drop)]) } };
  },
};
