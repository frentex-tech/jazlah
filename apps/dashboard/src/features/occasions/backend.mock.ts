// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. The JSON below is
// docs/contracts/v11-part3/occasions.md's, verbatim; the seeds are built from it. While the `occasions` flag is off
// (every flag starts off) the queue, detail and actions answer 404 FEATURE_DISABLED; the settings stay open (§2). An
// admin access token ending in «-limited» is answered PERMISSION_DENIED.
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockFlags } from '../flags/backend.mock';
import type { OccasionsBackend } from './backend';
import { quoteTotals, vatOf } from './money.mock';
import { adminActions } from './types';

// ——— The contract's JSON (§5.2, §5.3) ———

const LIST_PAGE = { "items": [ { "id": "4e2a9c71-8b3d-4f60-a1e5-7c9d0b2f3a48", "number": "OC-1043", "status": "needs_quote", "reviewReason": "carcasses",
  "type": { "id": "6a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d", "code": "wedding", "name": { "ar": "زواج", "en": "Wedding" } },
  "customer": { "id": "2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091", "name": "خالد", "phone": "+966500000001" },
  "summary": { "ar": "8 × حري كبير", "en": "8 × Harri large" }, "carcasses": 8,
  "eventDate": "2027-01-20", "fulfilment": "delivery", "city": { "ar": "الرياض", "en": "Riyadh" },
  "totalHalalas": 1104000, "quoteExpiresAt": null, "balanceOverdue": false,
  "orderNumber": null, "createdAt": "2027-01-04T10:00:00.000Z" } ],
  "nextCursor": "eyJrIjoiMDAxIn0" };

const COUNTS = { "needs_quote": 3, "quoted": 5, "accepted": 1, "deposit_paid": 4, "scheduled": 6,
  "fulfilled": 40, "cancelled": 7, "expired": 2, "balanceOverdue": 1 };

/** Ex B after the admin quote (§5.2). */
const EX_B = { "id": "4e2a9c71-8b3d-4f60-a1e5-7c9d0b2f3a48", "number": "OC-1043", "status": "quoted",
  "type": { "id": "6a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d", "code": "wedding", "name": { "ar": "زواج", "en": "Wedding" } },
  "customer": { "id": "2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091", "name": "خالد", "phone": "+966500000001" },
  "summary": { "ar": "8 × حري كبير", "en": "8 × Harri large" },
  "hostName": "خالد العتيبي", "guestCount": 300, "carcasses": 8,
  "eventDate": "2027-01-20", "window": { "start": "17:00", "end": "19:00" },
  "fulfilment": "delivery",
  "address": { "savedAddressId": "7c8d9e0f-1a2b-4c3d-8e4f-5a6b7c8d9e01", "label": "القاعة", "city": "الرياض", "district": "الملقا",
               "text": "الرياض، الملقا، قاعة الفرح", "latitude": 24.8, "longitude": 46.6 },
  "pickupPoint": null, "locationNote": null, "notes": null,
  "lines": [ { "id": "8d9e0f1a-2b3c-4d4e-9f50-6a7b8c9d0e1f", "productId": "9e0f1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b",
    "name": { "ar": "حري", "en": "Harri" }, "imageUrl": null,
    "size": { "id": "0f1a2b3c-4d5e-4f60-8172-8394a5b6c7d8", "approxWeightGrams": 25000, "tag": { "ar": "كبير", "en": "Large" } },
    "cutting": { "id": "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d", "name": { "ar": "تقطيع مناسبات", "en": "Occasion cut" } },
    "packaging": null, "exclusions": [], "cookDish": null,
    "quantity": 8, "estimateUnitPriceHalalas": 138000, "unitPriceHalalas": 118000,
    "cookExtraHalalas": 0, "totalHalalas": 944000 } ],
  "breakdown": [
    { "kind": "line", "label": { "ar": "8 × حري", "en": "8 × Harri" }, "amountHalalas": 944000 },
    { "kind": "services", "label": { "ar": "الذبح والتقطيع والتغليف", "en": "Slaughter, cutting and packing" }, "amountHalalas": 49567 },
    { "kind": "delivery", "label": { "ar": "التوصيل", "en": "Delivery" }, "amountHalalas": 5000 },
    { "kind": "vat", "label": { "ar": "شامل ضريبة القيمة المضافة 15%", "en": "Includes 15% VAT" }, "amountHalalas": 130248 } ],
  "estimateHalalas": 1104000, "quotedHalalas": 998567, "totalHalalas": 998567, "vatHalalas": 130248,
  "reviewReason": "carcasses", "changeRequestNote": null,
  "quote": { "carcassUnitHalalas": 118000, "servicesHalalas": 49567, "deliveryHalalas": 5000, "note": "شامل الذبح والتقطيع",
             "quotedAt": "2027-01-04T11:00:00.000Z", "expiresAt": "2027-01-06T11:00:00.000Z",
             "quotedBy": { "id": "3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b", "name": "سارة" } },
  "quoteExpiresAt": "2027-01-06T11:00:00.000Z",
  "depositPct": 30, "depositHalalas": 299570, "balanceHalalas": 698997,
  "balanceOpensAt": null, "balanceDueAt": null, "balanceMethod": null,
  "payments": [
    { "part": "deposit", "status": "locked", "amountHalalas": 299570, "refundedHalalas": 0, "method": null, "paidAt": null, "opensAt": null },
    { "part": "balance", "status": "locked", "amountHalalas": 698997, "refundedHalalas": 0, "method": null, "paidAt": null, "opensAt": null } ],
  "refunds": [],
  "allowedActions": ["reject"],
  "orderId": null, "orderNumber": null,
  "cancelledBy": null, "cancelReason": null,
  "timeline": [
    { "kind": "created", "at": "2027-01-04T10:00:00.000Z", "actor": { "type": "customer", "name": "خالد" }, "note": null },
    { "kind": "quoted", "at": "2027-01-04T11:00:00.000Z", "actor": { "type": "admin", "name": "سارة" }, "note": "شامل الذبح والتقطيع" } ],
  "createdAt": "2027-01-04T10:00:00.000Z", "updatedAt": "2027-01-04T11:00:00.000Z" };

/** Ex A after the deposit, the customer view (§5.3). */
const EX_A = { "id": "0b6c5e1a-2f3d-4e5f-8a9b-1c2d3e4f5a6b", "number": "OC-1042", "status": "deposit_paid",
  "type": { "id": "5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10", "code": "aqiqah", "name": { "ar": "عقيقة", "en": "Aqiqah" } },
  "summary": { "ar": "2 × خروف نعيمي", "en": "2 × Naemi lamb" },
  "hostName": "أبو خالد", "guestCount": 60, "carcasses": 2,
  "eventDate": "2027-01-14", "window": { "start": "12:00", "end": "14:00" },
  "fulfilment": "delivery",
  "address": { "savedAddressId": "c3d1e2f3-0a4b-4c5d-9e6f-7a8b9c0d1e2f", "label": "البيت", "city": "الرياض", "district": "الياسمين",
               "text": "الرياض، الياسمين، شارع 12", "latitude": 24.82, "longitude": 46.64 },
  "pickupPoint": null, "locationNote": "استراحة الياسمين، البوابة الشرقية", "notes": null,
  "lines": [ { "id": "e1f20304-a5b6-4c7d-8e9f-0a1b2c3d4e5f", "productId": "a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607", "name": { "ar": "خروف نعيمي", "en": "Naemi lamb" }, "imageUrl": "https://cdn.jazla-sa.com/p/naemi.jpg",
    "size": { "id": "5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7", "approxWeightGrams": 18000, "tag": { "ar": "وسط", "en": "Medium" } },
    "cutting": { "id": "c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f", "name": { "ar": "تقطيع ثلاجة", "en": "Fridge cut" } },
    "packaging": "vacuum", "exclusions": [], "cookDish": null,
    "quantity": 2, "estimateUnitPriceHalalas": 150000, "unitPriceHalalas": 150000,
    "cookExtraHalalas": 0, "totalHalalas": 300000 } ],
  "breakdown": [ { "kind": "line", "label": { "ar": "2 × خروف نعيمي", "en": "2 × Naemi lamb" }, "amountHalalas": 300000 },
                 { "kind": "delivery", "label": { "ar": "التوصيل", "en": "Delivery" }, "amountHalalas": 2500 },
                 { "kind": "vat", "label": { "ar": "شامل ضريبة القيمة المضافة 15%", "en": "Includes 15% VAT" }, "amountHalalas": 39457 } ],
  "estimateHalalas": 302500, "quotedHalalas": 302500, "totalHalalas": 302500, "vatHalalas": 39457,
  "reviewReason": null, "changeRequestNote": null,
  "quote": { "carcassUnitHalalas": null, "servicesHalalas": 0, "deliveryHalalas": 2500, "note": null,
             "quotedAt": "2027-01-04T09:00:00.000Z", "expiresAt": "2027-01-06T09:00:00.000Z" },
  "quoteExpiresAt": "2027-01-06T09:00:00.000Z",
  "depositPct": 30, "depositHalalas": 90750, "balanceHalalas": 211750,
  "balanceOpensAt": "2027-01-04T09:06:10.000Z", "balanceDueAt": "2027-01-12T21:00:00.000Z", "balanceMethod": null,
  "payments": [
    { "part": "deposit", "status": "paid", "amountHalalas": 90750, "refundedHalalas": 0, "method": "mada", "paidAt": "2027-01-04T09:06:10.000Z", "opensAt": null },
    { "part": "balance", "status": "due", "amountHalalas": 211750, "refundedHalalas": 0, "method": null, "paidAt": null, "opensAt": "2027-01-04T09:06:10.000Z" } ],
  "paymentMethods": ["mada", "card", "cod"],
  "refunds": [],
  "refundOnCancelHalalas": 90750,
  "allowedActions": ["pay_balance", "choose_cod_balance", "cancel"],
  "orderId": "7f1e2d3c-4b5a-4968-8776-655443322110", "orderNumber": "JZ-270104-0007",
  "cancelledBy": null, "cancelReason": null,
  "timeline": [
    { "kind": "created", "at": "2027-01-04T09:00:00.000Z", "actor": { "type": "customer", "name": "أبو خالد" }, "note": null },
    { "kind": "quoted", "at": "2027-01-04T09:00:00.000Z", "actor": { "type": "system", "name": null }, "note": null },
    { "kind": "accepted", "at": "2027-01-04T09:04:00.000Z", "actor": { "type": "customer", "name": "أبو خالد" }, "note": null },
    { "kind": "deposit_paid", "at": "2027-01-04T09:06:10.000Z", "actor": { "type": "system", "name": null }, "note": null } ],
  "createdAt": "2027-01-04T09:00:00.000Z", "updatedAt": "2027-01-04T09:06:10.000Z" };

const SETTINGS_JSON = { "depositPct": 30, "reviewThresholdCarcasses": 5, "reviewThresholdHalalas": 1000000,
  "balanceDueDaysBefore": 1, "quoteValidityHours": 48, "carcassesPerDay": 20,
  "arrivalWindows": [ { "start": "08:00", "end": "10:00" }, { "start": "12:00", "end": "14:00" }, { "start": "17:00", "end": "19:00" } ],
  "productIds": ["a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607"] };

// ——— The states the contract describes in words ———

/** Ex A as the admin reads it (§5.2: `customer` and `quote.quotedBy` added, the customer-only fields left out). */
const adminOf = ({ refundOnCancelHalalas: _r, paymentMethods: _p, ...a }: typeof EX_A) => ({
  ...a,
  customer: { id: '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a', name: 'أبو خالد', phone: '+966500000002' },
  quote: { ...a.quote, quotedBy: null },
  allowedActions: [] as AdminActionList,
});
type AdminActionList = typeof EX_B.allowedActions;
const ADMIN_A = adminOf(EX_A);

/** Ex B before the quote (§4.4: 8 > 5 → needs_quote, the estimate shown, `quotedHalalas` null; `quote` null, §5.3). */
const NEEDS_QUOTE = {
  ...EX_B,
  status: 'needs_quote',
  lines: EX_B.lines.map((l) => ({ ...l, unitPriceHalalas: l.estimateUnitPriceHalalas, totalHalalas: l.estimateUnitPriceHalalas * l.quantity + l.cookExtraHalalas })),
  breakdown: [
    { kind: 'line', label: { ar: '8 × حري', en: '8 × Harri' }, amountHalalas: 1_104_000 },
    { kind: 'delivery', label: { ar: 'التوصيل', en: 'Delivery' }, amountHalalas: 0 },
    { kind: 'vat', label: { ar: 'شامل ضريبة القيمة المضافة 15%', en: 'Includes 15% VAT' }, amountHalalas: vatOf(1_104_000) },
  ],
  quotedHalalas: null, totalHalalas: 1_104_000, vatHalalas: vatOf(1_104_000),
  quote: null, quoteExpiresAt: null, depositPct: null, depositHalalas: null, balanceHalalas: null,
  payments: [] as typeof EX_B.payments,
  allowedActions: adminActions('needs_quote') as AdminActionList,
  timeline: EX_B.timeline.slice(0, 1),
  updatedAt: EX_B.createdAt,
};

// ——— Types inferred from the JSON above ———

/** All the keys of a union of example objects, and one key's values across them (null where an example lacks it). */
type KeysOf<T> = T extends unknown ? keyof T : never;
type ValueOf<T, K extends PropertyKey> = T extends unknown ? (K extends keyof T ? T[K] : null) : never;
/**
 * One type for a union of JSON examples, merged key by key: a value null in one example is nullable, and one null in
 * every example is `string | null` (all of them are texts or ids, apart from `pickupPoint` and `cookDish`).
 */
type Shape<T> = [T] extends [null]
  ? string | null
  : null extends T
    ? Shape<Exclude<T, null>> | null
    : [T] extends [readonly (infer U)[]]
      ? Shape<U>[]
      : [T] extends [object]
        ? { -readonly [K in KeysOf<T>]: Shape<ValueOf<T, K>> }
        : T;

// shortcut: types inferred from the contract JSON until #121 lands; then use Schemas['AdminOccasionResponseDto'] etc. and generate the client.
export type AdminOccasionJson = Shape<typeof EX_B | typeof ADMIN_A | typeof NEEDS_QUOTE>;
type RowKeys = keyof (typeof LIST_PAGE)['items'][number];
type Row = (typeof LIST_PAGE)['items'][number];
/** The row example, merged with Ex A's fields as a row (its nullable `reviewReason`, its order number). */
export type RowJson = Shape<Row | (Pick<typeof ADMIN_A, RowKeys & keyof typeof ADMIN_A> & Pick<Row, 'city' | 'balanceOverdue'>)>;
export type PageJson = { items: RowJson[]; nextCursor: Shape<typeof LIST_PAGE.nextCursor | null> };
export type CountsJson = Shape<typeof COUNTS>;
export type SettingsJson = Shape<typeof SETTINGS_JSON>;

// ——— The mock ———

type Seed = { o: AdminOccasionJson; city: { ar: string; en: string }; balanceOverdue: boolean };
type State = { seeds: Seed[]; settings: SettingsJson };
const g = globalThis as { __occasions?: State };
const RIYADH = LIST_PAGE.items[0]!.city;
// shortcut: the mock's admin is always Ex B's «سارة»; the API names the caller.
const ADMIN = EX_B.quote.quotedBy;

function seed(): State {
  const b = (id: string, number: string, name: string, phone: string, createdAt: string, extra: Partial<AdminOccasionJson>): AdminOccasionJson => ({
    ...structuredClone(EX_B as AdminOccasionJson), id, number, customer: { id: crypto.randomUUID(), name, phone }, createdAt, ...extra,
  });
  const created = (o: AdminOccasionJson, name: string) => ({ ...o.timeline[0]!, at: o.createdAt, actor: { type: 'customer', name } });
  const quoted = b('5f3b0d82-9c4e-4a71-b2f6-8d0e1c3a4b59', 'OC-1044', 'سلطان العتيبي', '+966500000003', '2027-01-04T08:00:00.000Z', {});
  quoted.timeline[0] = created(quoted, 'سلطان العتيبي');
  const expired = b('6a4c1e93-2d5f-4b80-9c17-3e4f5a6b7c80', 'OC-1045', 'ماجد الشمري', '+966500000004', '2027-01-02T08:00:00.000Z', { status: 'expired', allowedActions: adminActions('expired') });
  expired.timeline = [created(expired, 'ماجد الشمري'), expired.timeline[1]!, { kind: 'expired', at: EX_B.quoteExpiresAt, actor: { type: 'system', name: null }, note: null }];
  const accepted = b('7b5d2fa4-3e60-4c91-8d28-4f5a6b7c8d91', 'OC-1046', 'فهد الدوسري', '+966500000005', '2027-01-04T12:00:00.000Z', { status: 'accepted', allowedActions: adminActions('accepted') });
  accepted.timeline = [created(accepted, 'فهد الدوسري'), accepted.timeline[1]!, { kind: 'accepted', at: '2027-01-04T13:00:00.000Z', actor: { type: 'customer', name: 'فهد الدوسري' }, note: null }];
  const rejected: AdminOccasionJson = {
    ...structuredClone(NEEDS_QUOTE as AdminOccasionJson), id: '8c6e30b5-4f71-4da2-9e39-5a6b7c8d9ea2', number: 'OC-1041', type: EX_A.type,
    customer: { id: crypto.randomUUID(), name: 'نورة القحطاني', phone: '+966500000006' }, status: 'cancelled', allowedActions: [],
    cancelledBy: 'admin', cancelReason: 'التاريخ مكتمل', createdAt: '2027-01-01T08:00:00.000Z', updatedAt: '2027-01-01T10:00:00.000Z',
  };
  rejected.timeline = [created(rejected, 'نورة القحطاني'), { kind: 'rejected', at: '2027-01-01T10:00:00.000Z', actor: { type: 'admin', name: ADMIN.name }, note: 'التاريخ مكتمل' }];
  return {
    seeds: [
      { o: structuredClone(NEEDS_QUOTE as AdminOccasionJson), city: RIYADH, balanceOverdue: false },
      { o: structuredClone(ADMIN_A as AdminOccasionJson), city: RIYADH, balanceOverdue: false },
      { o: quoted, city: RIYADH, balanceOverdue: false },
      { o: expired, city: { ar: 'الخرج', en: 'Al-Kharj' }, balanceOverdue: false },
      { o: accepted, city: RIYADH, balanceOverdue: false },
      { o: rejected, city: { ar: 'الدرعية', en: 'Diriyah' }, balanceOverdue: false },
    ],
    settings: structuredClone(SETTINGS_JSON),
  };
}
const state = (): State => (g.__occasions ??= seed());

const PAGE = 10;
const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const notFound = { ok: false, code: 'NOT_FOUND', status: 404 } as const;
const disabled = { ok: false, code: 'FEATURE_DISABLED', status: 404, details: { feature: 'occasions' } } as const;
const limited = (token: string) => token.endsWith('-limited');
/** Flag first (404 FEATURE_DISABLED), then the area (403): null when the call may go on. */
async function guard(token: string) {
  const f = await mockFlags.flags('ar');
  if (!f.ok || !f.data.occasions) return disabled;
  return limited(token) ? denied : null;
}
const find = (id: string) => state().seeds.find((s) => s.o.id === id)?.o;
const rowOf = ({ o, city, balanceOverdue }: Seed): RowJson => ({
  id: o.id, number: o.number, status: o.status, reviewReason: o.reviewReason, type: o.type, customer: o.customer, summary: o.summary, carcasses: o.carcasses,
  eventDate: o.eventDate, fulfilment: o.fulfilment, city, totalHalalas: o.totalHalalas, quoteExpiresAt: o.quoteExpiresAt, balanceOverdue, orderNumber: o.orderNumber, createdAt: o.createdAt,
});
const event = (kind: string, note: string | null) => ({ kind, at: new Date().toISOString(), actor: { type: 'admin', name: ADMIN.name }, note });

export const mockOccasions: OccasionsBackend = {
  async list(token, _l, { status, q, from, to, balanceOverdue, cursor }) {
    const refused = await guard(token);
    if (refused) return refused;
    const needle = q?.toLowerCase();
    const rows = state().seeds
      .filter(({ o, balanceOverdue: overdue }) =>
        (!status || o.status === status) && (!from || o.eventDate >= from) && (!to || o.eventDate <= to) && (balanceOverdue === undefined || overdue === (balanceOverdue === 'true')) &&
        (!needle || [o.number, o.orderNumber, o.customer.name, o.customer.phone].some((v) => v?.toLowerCase().includes(needle))))
      // Without a status, needs_quote first, then newest first (§5.2).
      .sort((a, b) => (status ? 0 : Number(b.o.status === 'needs_quote') - Number(a.o.status === 'needs_quote')) || b.o.createdAt.localeCompare(a.o.createdAt))
      .map(rowOf);
    const start = cursor ? Number(cursor) : 0;
    return { ok: true, data: { items: rows.slice(start, start + PAGE), nextCursor: start + PAGE < rows.length ? String(start + PAGE) : null } };
  },
  async counts(token) {
    const refused = await guard(token);
    if (refused) return refused;
    const counts = Object.fromEntries(Object.keys(COUNTS).map((k) => [k, 0])) as CountsJson;
    for (const s of state().seeds) {
      counts[s.o.status as keyof CountsJson] += 1;
      if (s.balanceOverdue) counts.balanceOverdue += 1;
    }
    return { ok: true, data: counts };
  },
  async get(token, _l, id) {
    const refused = await guard(token);
    if (refused) return refused;
    const o = find(id);
    return o ? { ok: true, data: o } : notFound;
  },
  async quote(token, _l, id, body): Promise<ApiResult<AdminOccasionJson>> {
    const refused = await guard(token);
    if (refused) return refused;
    const o = find(id);
    if (!o) return notFound;
    if (!adminActions(o.status).includes('quote')) return { ok: false, code: 'QUOTE_NOT_ALLOWED', status: 409, details: { status: o.status, action: 'quote' } };
    const { depositPct, quoteValidityHours } = state().settings;
    const t = quoteTotals(o.lines, body, depositPct);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + quoteValidityHours * 3_600_000).toISOString();
    const lines = o.lines.map((l) => ({ ...l, unitPriceHalalas: body.carcassUnitHalalas, totalHalalas: body.carcassUnitHalalas * l.quantity + l.cookExtraHalalas }));
    const label = (ar: string, en: string) => ({ ar, en });
    Object.assign(o, {
      status: 'quoted',
      lines,
      breakdown: [
        ...lines.flatMap((l) => [
          { kind: 'line', label: label(`${l.quantity} × ${l.name.ar}`, `${l.quantity} × ${l.name.en}`), amountHalalas: l.unitPriceHalalas * l.quantity },
          ...(l.cookExtraHalalas ? [{ kind: 'cook', label: label(`الطبخ: ${l.name.ar}`, `Cooking: ${l.name.en}`), amountHalalas: l.cookExtraHalalas }] : []),
        ]),
        ...(body.servicesHalalas ? [{ kind: 'services', label: label('الذبح والتقطيع والتغليف', 'Slaughter, cutting and packing'), amountHalalas: body.servicesHalalas }] : []),
        ...(o.fulfilment === 'delivery' ? [{ kind: 'delivery', label: label('التوصيل', 'Delivery'), amountHalalas: body.deliveryHalalas }] : []),
        { kind: 'vat', label: label('شامل ضريبة القيمة المضافة 15%', 'Includes 15% VAT'), amountHalalas: t.vat },
      ],
      quotedHalalas: t.quoted, totalHalalas: t.quoted, vatHalalas: t.vat,
      quote: { carcassUnitHalalas: body.carcassUnitHalalas, servicesHalalas: body.servicesHalalas, deliveryHalalas: body.deliveryHalalas, note: body.note || null, quotedAt: now.toISOString(), expiresAt, quotedBy: ADMIN },
      quoteExpiresAt: expiresAt,
      depositPct, depositHalalas: t.deposit, balanceHalalas: t.balance,
      payments: [
        { part: 'deposit', status: 'locked', amountHalalas: t.deposit, refundedHalalas: 0, method: null, paidAt: null, opensAt: null },
        { part: 'balance', status: 'locked', amountHalalas: t.balance, refundedHalalas: 0, method: null, paidAt: null, opensAt: null },
      ],
      allowedActions: adminActions('quoted'),
      timeline: [...o.timeline, event('quoted', body.note || null)],
      updatedAt: now.toISOString(),
    } satisfies Partial<AdminOccasionJson>);
    return { ok: true, data: o };
  },
  async reject(token, _l, id, { reason }): Promise<ApiResult<AdminOccasionJson>> {
    const refused = await guard(token);
    if (refused) return refused;
    const o = find(id);
    if (!o) return notFound;
    if (!adminActions(o.status).includes('reject')) return { ok: false, code: 'OCCASION_ACTION_NOT_ALLOWED', status: 409, details: { status: o.status, action: 'reject' } };
    Object.assign(o, {
      status: 'cancelled', cancelledBy: 'admin', cancelReason: reason, allowedActions: [],
      timeline: [...o.timeline, event('rejected', reason)], updatedAt: new Date().toISOString(),
    } satisfies Partial<AdminOccasionJson>);
    return { ok: true, data: o };
  },
  async settings(token) {
    return limited(token) ? denied : { ok: true, data: state().settings };
  },
  async updateSettings(token, _l, body) {
    if (limited(token)) return denied;
    return { ok: true, data: (state().settings = structuredClone(body)) };
  },
};
