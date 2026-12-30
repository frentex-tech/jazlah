// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. The seeds are
// built from the contract's JSON (contract.mock.ts). While the `occasions` flag is off (every flag starts off) the queue, detail and actions answer 404
// FEATURE_DISABLED; the settings stay open (§2). An admin access token ending in «-limited» is answered PERMISSION_DENIED.
import type { Schemas } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockFlags } from '../flags/backend.mock';
import type { OccasionsBackend } from './backend';
import { quoteTotals, vatOf } from './money.mock';
import { COUNTS, EX_A, EX_A_REFUNDED, EX_B, EX_C_LINE, PICKUP_POINT, SETTINGS_JSON } from './contract.mock';
import { type AdminOccasion, adminActions, type OccasionCounts, type OccasionRow, type OccasionSettings } from './types';

// ——— The states the contract describes in words ———

/** A customer detail as the admin reads it (§5.2: `customer` and `quote.quotedBy` added, the customer-only fields left out). */
const adminOf = ({ refundOnCancelHalalas: _r, paymentMethods: _p, allowedActions: _a, ...a }: Schemas['OccasionResponseDto'], customer: AdminOccasion['customer']): AdminOccasion => ({
  ...structuredClone(a),
  customer,
  quote: a.quote && { ...a.quote, quotedBy: null },
  allowedActions: adminActions(a.status),
});
const ADMIN_A = adminOf(EX_A, { id: '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a', name: 'أبو خالد', phone: '+966500000002' });

/** Ex B before the quote (§4.4: 8 > 5 → needs_quote, the estimate shown, `quotedHalalas` null; `quote` null, §5.3). */
const NEEDS_QUOTE: AdminOccasion = {
  ...EX_B,
  status: 'needs_quote',
  lines: EX_B.lines.map((l) => ({ ...l, unitPriceHalalas: l.estimateUnitPriceHalalas, totalHalalas: l.estimateUnitPriceHalalas * l.quantity + l.cookExtraHalalas })),
  breakdown: [
    { kind: 'line', label: { ar: '8 × حري', en: '8 × Harri' }, amountHalalas: 1_104_000 },
    { kind: 'delivery', label: { ar: 'التوصيل', en: 'Delivery' }, amountHalalas: 0 },
    { kind: 'vat', label: { ar: 'شامل ضريبة القيمة المضافة 15%', en: 'Includes 15% VAT' }, amountHalalas: vatOf(1_104_000) },
  ],
  quotedHalalas: null, totalHalalas: 1_104_000, vatHalalas: vatOf(1_104_000),
  quote: null, quoteExpiresAt: null, depositPct: null, depositHalalas: null, balanceHalalas: null, paidHalalas: 0, balanceStatus: null,
  payments: [],
  allowedActions: adminActions('needs_quote'),
  timeline: EX_B.timeline.slice(0, 1),
  updatedAt: EX_B.createdAt,
};

/** Ex C (§4.4) after `choose_cod_balance`: Ex A's shape with §5.4's line, 25% deposit, the balance in cash. */
const EX_C: AdminOccasion = {
  ...structuredClone(ADMIN_A),
  id: '9d7f41c6-5a82-4eb3-8f4a-6b7c8d9eafb3', number: 'OC-1047', status: 'scheduled',
  customer: { id: 'a1b2c3d4-0000-4e5f-8a9b-0c1d2e3f4a5b', name: 'عبدالله الحربي', phone: '+966500000007' },
  summary: { ar: '3 × ماعز', en: '3 × Goat' }, hostName: 'عبدالله الحربي', guestCount: 40, carcasses: 3, locationNote: null,
  lines: [EX_C_LINE],
  breakdown: [
    { kind: 'line', label: { ar: '3 × ماعز', en: '3 × Goat' }, amountHalalas: 270_000 },
    { kind: 'cook', label: { ar: 'الطبخ: مندي', en: 'Cooking: Mandi' }, amountHalalas: 18_000 },
    { kind: 'delivery', label: { ar: 'التوصيل', en: 'Delivery' }, amountHalalas: 2_500 },
    { kind: 'vat', label: { ar: 'شامل ضريبة القيمة المضافة 15%', en: 'Includes 15% VAT' }, amountHalalas: 37_891 },
  ],
  estimateHalalas: 290_500, quotedHalalas: 290_500, totalHalalas: 290_500, vatHalalas: 37_891,
  depositPct: 25, depositHalalas: 72_625, balanceHalalas: 217_875, paidHalalas: 72_625, balanceStatus: 'cod', balanceMethod: 'cod',
  payments: [
    { part: 'deposit', status: 'paid', amountHalalas: 72_625, refundedHalalas: 0, method: 'mada', paidAt: '2027-01-04T09:06:10.000Z', opensAt: null },
    { part: 'balance', status: 'cod', amountHalalas: 217_875, refundedHalalas: 0, method: 'cod', paidAt: null, opensAt: '2027-01-04T09:06:10.000Z' },
  ],
  allowedActions: adminActions('scheduled'),
  orderId: '8a2f3e4d-5c6b-4a79-8887-766554433221', orderNumber: 'JZ-270104-0008',
  timeline: [...ADMIN_A.timeline, { kind: 'balance_cod', at: '2027-01-05T10:00:00.000Z', actor: { type: 'customer', name: 'عبدالله الحربي' }, note: null }],
};

// ——— The mock ———
// ——— The mock ———

type Seed = { o: AdminOccasion; balanceOverdue: boolean };
type State = { seeds: Seed[]; settings: OccasionSettings };
const g = globalThis as { __occasions?: State };
// shortcut: the mock's admin is always Ex B's «سارة»; the API names the caller.
const ADMIN = EX_B.quote!.quotedBy!;

/** OC-1049's animal reserved at a farm visit (animals.md §4.4): 1,500 SAR deposit + 50 SAR visit-fee credit prepaid. */
const LINKED_ANIMAL: NonNullable<AdminOccasion['linkedAnimal']> = {
  id: '3c2b1a09-8f7e-4d6c-9b5a-4f3e2d1c0b9a', number: 'AN-000001', tagNumber: 'SA-1024',
  product: { id: NEEDS_QUOTE.lines[0]!.productId, nameAr: NEEDS_QUOTE.lines[0]!.name.ar, nameEn: NEEDS_QUOTE.lines[0]!.name.en },
  size: { id: NEEDS_QUOTE.lines[0]!.size.id, nameAr: 'كبير', nameEn: 'Large' },
  agreedPriceHalalas: 185_000, depositHalalas: 150_000, visitFeeCreditHalalas: 5_000, prepaidHalalas: 155_000,
};

function seed(): State {
  const b = (id: string, number: string, name: string, phone: string, createdAt: string, extra: Partial<AdminOccasion>): AdminOccasion => ({
    ...structuredClone(EX_B), id, number, customer: { id: crypto.randomUUID(), name, phone }, createdAt, ...extra,
  });
  const created = (o: AdminOccasion, name: string): AdminOccasion['timeline'][number] => ({ ...o.timeline[0]!, at: o.createdAt, actor: { type: 'customer', name } });
  const city = (ar: string) => ({ ar, en: ar }); // the address's one text in both languages (§5.3)
  const quoted = b('5f3b0d82-9c4e-4a71-b2f6-8d0e1c3a4b59', 'OC-1044', 'سلطان العتيبي', '+966500000003', '2027-01-04T08:00:00.000Z', {});
  quoted.timeline[0] = created(quoted, 'سلطان العتيبي');
  const expired = b('6a4c1e93-2d5f-4b80-9c17-3e4f5a6b7c80', 'OC-1045', 'ماجد الشمري', '+966500000004', '2027-01-02T08:00:00.000Z', { status: 'expired', allowedActions: adminActions('expired'), city: city('الخرج') });
  expired.timeline = [created(expired, 'ماجد الشمري'), expired.timeline[1]!, { kind: 'expired', at: EX_B.quoteExpiresAt!, actor: { type: 'system', name: null }, note: null }];
  const accepted = b('7b5d2fa4-3e60-4c91-8d28-4f5a6b7c8d91', 'OC-1046', 'فهد الدوسري', '+966500000005', '2027-01-04T12:00:00.000Z', { status: 'accepted', allowedActions: adminActions('accepted') });
  accepted.timeline = [created(accepted, 'فهد الدوسري'), accepted.timeline[1]!, { kind: 'accepted', at: '2027-01-04T13:00:00.000Z', actor: { type: 'customer', name: 'فهد الدوسري' }, note: null }];
  // A pickup request (§5.4's pickupPoint): no address and no city, no delivery.
  const pickup = b('0c8e52d7-6b93-4fc4-9a5b-7c8d9eafb0c4', 'OC-1048', 'ريم السبيعي', '+966500000008', '2027-01-03T08:00:00.000Z', {
    fulfilment: 'pickup', address: null, city: null, pickupPoint: structuredClone(PICKUP_POINT),
  });
  pickup.timeline[0] = created(pickup, 'ريم السبيعي');
  const rejected: AdminOccasion = {
    ...structuredClone(NEEDS_QUOTE), id: '8c6e30b5-4f71-4da2-9e39-5a6b7c8d9ea2', number: 'OC-1041', type: EX_A.type, city: city('الدرعية'),
    customer: { id: crypto.randomUUID(), name: 'نورة القحطاني', phone: '+966500000006' }, status: 'cancelled', allowedActions: [],
    cancelledBy: 'admin', cancelReason: 'التاريخ مكتمل', createdAt: '2027-01-01T08:00:00.000Z', updatedAt: '2027-01-01T10:00:00.000Z',
  };
  rejected.timeline = [created(rejected, 'نورة القحطاني'), { kind: 'rejected', at: '2027-01-01T10:00:00.000Z', actor: { type: 'admin', name: ADMIN.name }, note: 'التاريخ مكتمل' }];
  const cancelledA: AdminOccasion = {
    ...adminOf({ ...EX_A, ...EX_A_REFUNDED }, { id: crypto.randomUUID(), name: 'منيرة الزهراني', phone: '+966500000009' }),
    id: '1d9a63e8-7ca4-40d5-8b6c-8d9eafb0c1d5', number: 'OC-1040', createdAt: '2027-01-03T09:00:00.000Z', updatedAt: '2027-01-06T10:00:00.000Z',
  };
  cancelledA.timeline = [...ADMIN_A.timeline, { kind: 'cancelled', at: '2027-01-06T10:00:00.000Z', actor: { type: 'customer', name: 'منيرة الزهراني' }, note: EX_A_REFUNDED.cancelReason }];
  // A request from a farm visit: its reserved animal is linked (animals.md §4.4).
  const withAnimal: AdminOccasion = {
    ...structuredClone(NEEDS_QUOTE), id: '2b7c9e14-5d3a-4f86-9c21-6e8f0a1b2c3d', number: 'OC-1049', createdAt: '2027-01-04T07:00:00.000Z',
    customer: { id: crypto.randomUUID(), name: 'بندر الغامدي', phone: '+966500000010' }, linkedAnimal: LINKED_ANIMAL, prepaidHalalas: LINKED_ANIMAL.prepaidHalalas,
  };
  withAnimal.timeline[0] = created(withAnimal, 'بندر الغامدي');
  return {
    seeds: [
      { o: structuredClone(NEEDS_QUOTE), balanceOverdue: false },
      { o: withAnimal, balanceOverdue: false },
      { o: structuredClone(ADMIN_A), balanceOverdue: false },
      { o: quoted, balanceOverdue: false },
      { o: expired, balanceOverdue: false },
      { o: accepted, balanceOverdue: false },
      { o: rejected, balanceOverdue: false },
      { o: structuredClone(EX_C), balanceOverdue: false },
      { o: pickup, balanceOverdue: false },
      { o: cancelledA, balanceOverdue: false },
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
const rowOf = ({ o, balanceOverdue }: Seed): OccasionRow => ({
  id: o.id, number: o.number, status: o.status, reviewReason: o.reviewReason, type: o.type, customer: o.customer, summary: o.summary, carcasses: o.carcasses,
  eventDate: o.eventDate, fulfilment: o.fulfilment, city: o.city, totalHalalas: o.totalHalalas, quoteExpiresAt: o.quoteExpiresAt, balanceOverdue, orderNumber: o.orderNumber, createdAt: o.createdAt,
});
const event = (kind: AdminOccasion['timeline'][number]['kind'], note: string | null): AdminOccasion['timeline'][number] => ({ kind, at: new Date().toISOString(), actor: { type: 'admin', name: ADMIN.name }, note });

export const mockOccasions: OccasionsBackend = {
  async list(token, _l, { status, q, from, to, balanceOverdue, cursor }) {
    const refused = await guard(token);
    if (refused) return refused;
    const needle = q?.toLowerCase();
    const rows = state().seeds
      .filter(({ o, balanceOverdue: overdue }) =>
        (!status || o.status === status) && (!from || o.eventDate >= from) && (!to || o.eventDate <= to) && (balanceOverdue === undefined || overdue === balanceOverdue) &&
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
    const counts = Object.fromEntries(Object.keys(COUNTS).map((k) => [k, 0])) as OccasionCounts;
    for (const s of state().seeds) {
      counts[s.o.status] += 1;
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
  async quote(token, _l, id, body): Promise<ApiResult<AdminOccasion>> {
    const refused = await guard(token);
    if (refused) return refused;
    const o = find(id);
    if (!o) return notFound;
    if (!adminActions(o.status).includes('quote')) return { ok: false, code: 'QUOTE_NOT_ALLOWED', status: 409, details: { status: o.status, action: 'quote' } };
    const { depositPct, quoteValidityHours } = state().settings;
    // The animal's agreed price joins the total as a line outside the carcass price (quantity 0 × carcass + its price).
    const t = quoteTotals([...o.lines.filter((l) => !l.reservedAnimalId), ...(o.linkedAnimal ? [{ quantity: 0, cookExtraHalalas: o.linkedAnimal.agreedPriceHalalas }] : [])], body, depositPct);
    if (o.linkedAnimal && t.quoted <= o.linkedAnimal.prepaidHalalas)
      return { ok: false, code: 'OCCASION_QUOTE_COVERED_BY_ANIMAL', status: 422, details: { prepaidHalalas: o.linkedAnimal.prepaidHalalas } };
    const prepaid = o.linkedAnimal?.prepaidHalalas ?? 0;
    const depositDue = Math.max(0, t.deposit - prepaid);
    const balanceDue = t.balance - Math.max(0, prepaid - t.deposit);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + quoteValidityHours * 3_600_000).toISOString();
    const own = o.lines.filter((l) => !l.reservedAnimalId).map((l) => ({ ...l, unitPriceHalalas: body.carcassUnitHalalas, totalHalalas: body.carcassUnitHalalas * l.quantity + l.cookExtraHalalas }));
    const a = o.linkedAnimal;
    // #1081: the linked animal is its own last line, at its agreed price, quantity 1, outside the carcass price.
    const lines = a ? [...own, { ...own[0]!, id: crypto.randomUUID(), reservedAnimalId: a.id, name: { ar: a.product.nameAr, en: a.product.nameEn }, quantity: 1, cookDish: null, cookExtraHalalas: 0, unitPriceHalalas: a.agreedPriceHalalas, estimateUnitPriceHalalas: a.agreedPriceHalalas, totalHalalas: a.agreedPriceHalalas }] : own;
    const entry = (kind: AdminOccasion['breakdown'][number]['kind'], ar: string, en: string, amountHalalas: number) => ({ kind, label: { ar, en }, amountHalalas });
    Object.assign(o, {
      status: 'quoted',
      lines,
      breakdown: [
        ...lines.flatMap((l) => [
          entry('line', `${l.quantity} × ${l.name.ar}`, `${l.quantity} × ${l.name.en}`, l.unitPriceHalalas * l.quantity),
          ...(l.cookExtraHalalas ? [entry('cook', `الطبخ: ${l.cookDish?.name.ar ?? l.name.ar}`, `Cooking: ${l.cookDish?.name.en ?? l.name.en}`, l.cookExtraHalalas)] : []),
        ]),
        ...(body.servicesHalalas ? [entry('services', 'الذبح والتقطيع والتغليف', 'Slaughter, cutting and packing', body.servicesHalalas)] : []),
        ...(o.fulfilment === 'delivery' ? [entry('delivery', 'التوصيل', 'Delivery', body.deliveryHalalas)] : []),
        entry('vat', 'شامل ضريبة القيمة المضافة 15%', 'Includes 15% VAT', t.vat),
      ],
      quotedHalalas: t.quoted, totalHalalas: t.quoted, vatHalalas: t.vat,
      quote: { carcassUnitHalalas: body.carcassUnitHalalas, servicesHalalas: body.servicesHalalas, deliveryHalalas: body.deliveryHalalas, note: body.note || null, quotedAt: now.toISOString(), expiresAt, quotedBy: ADMIN },
      quoteExpiresAt: expiresAt,
      depositPct, depositHalalas: t.deposit, balanceHalalas: t.balance, paidHalalas: 0, balanceStatus: 'locked',
      // The animal's prepaid amount comes off the deposit first, then the balance (animals.md §4.4).
      prepaidHalalas: prepaid, depositDueHalalas: depositDue, balanceDueHalalas: balanceDue,
      payments: [
        { part: 'deposit', status: 'locked', amountHalalas: depositDue, refundedHalalas: 0, method: null, paidAt: null, opensAt: null },
        { part: 'balance', status: 'locked', amountHalalas: balanceDue, refundedHalalas: 0, method: null, paidAt: null, opensAt: null },
      ],
      allowedActions: adminActions('quoted'),
      timeline: [...o.timeline, event('quoted', body.note || null)],
      updatedAt: now.toISOString(),
    } satisfies Partial<AdminOccasion>);
    return { ok: true, data: o };
  },
  async reject(token, _l, id, { reason }): Promise<ApiResult<AdminOccasion>> {
    const refused = await guard(token);
    if (refused) return refused;
    const o = find(id);
    if (!o) return notFound;
    if (!adminActions(o.status).includes('reject')) return { ok: false, code: 'OCCASION_ACTION_NOT_ALLOWED', status: 409, details: { status: o.status, action: 'reject' } };
    Object.assign(o, {
      status: 'cancelled', cancelledBy: 'admin', cancelReason: reason, allowedActions: [],
      timeline: [...o.timeline, event('rejected', reason)], updatedAt: new Date().toISOString(),
    } satisfies Partial<AdminOccasion>);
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
