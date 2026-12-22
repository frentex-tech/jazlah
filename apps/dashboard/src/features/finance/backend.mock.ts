// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. One ledger per
// approved store of the admin vendors mock, dated from today, so the admin's balances and the store's earnings come from
// the same entries (the vendor session is «مجازر الفلاح»). An access token ending in «-limited» is PERMISSION_DENIED.
import { mockVendors } from '@/features/admin-vendors/backend.mock';
import type { ApiResult } from '@/lib/auth/panel-session';
import { addDays, riyadhToday } from '@/lib/date';
import type { FinanceBackend } from './backend';
import type { Balance, Entry, Payout, Range } from './types';

type Line = [daysAgo: number, kind: 'sale' | 'refund' | 'payout', ref: string, salesHalalas: number];
// Rows of 73 (the store's entries) and 76 (the balances and payouts), dated back from today.
const PLAN: Record<string, { lines: Line[]; next: string; account: string }> = {
  'Al Falah Butchery': {
    next: 'P-0318', account: 'مجازر الفلاح',
    lines: [[16, 'sale', '10398', 43100], [15, 'sale', '10391', 27500], [12, 'payout', 'P-0316', 0], [10, 'sale', '10422', 35605], [9, 'sale', '10431', 21000], [5, 'payout', 'P-0317', 0],
      [4, 'sale', '10459', 41000], [4, 'refund', 'C-2031', -8900], [3, 'sale', '10466', 24500], [3, 'sale', '10470', 118000], [2, 'sale', '10481', 9600], [2, 'sale', '10478', 64000]],
  },
  'Riyadh Carcasses': { next: 'P-0411', account: 'ذبائح الرياض', lines: [[11, 'sale', '10402', 182000], [5, 'payout', 'P-0410', 0], [3, 'sale', '10455', 241000], [1, 'sale', '10476', 96500]] },
  'Al Rai Markets': { next: 'P-0204', account: 'أسواق الراعي', lines: [[13, 'sale', '10389', 152000], [6, 'payout', 'P-0203', 0], [4, 'sale', '10444', 118000], [3, 'sale', '10461', 56000]] },
};
const FINANCE_ADMIN = { id: '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d', name: 'نورة العتيبي' };

type Store = { entries: Map<string, Entry[]>; payouts: Payout[]; today: string };
const g = globalThis as { __finance?: Store };
const uuid = (n: number, p = 'f1') => `${p}000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const at = (day: string) => `${day}T09:00:00.000Z`; // 12:00 Riyadh
/** The next Thursday (the payout day) after `today`. */
const thursdayAfter = (today: string) => addDays(today, ((4 - new Date(`${today}T00:00:00Z`).getUTCDay() + 7) % 7) || 7);

function seed(): Store {
  const today = riyadhToday();
  const entries = new Map<string, Entry[]>();
  const payouts: Payout[] = [];
  let n = 0;
  for (const v of mockVendors.values()) {
    const plan = PLAN[v.name.en];
    if (!plan) continue;
    const rate = v.commissionBasisPoints;
    const list: Entry[] = [];
    let balance = 0;
    let open: Entry[] = [];
    const iban = v.ibanMasked?.slice(-4) ?? null;
    const payout = (number: string, amount: number, days: [number, number], status: Payout['status'], day: string, paid: boolean): Payout => ({
      id: uuid(++n, 'f2'), number, vendorId: v.id, vendorName: v.name, ibanLast4: iban, amountHalalas: amount, status,
      periodStart: addDays(today, -days[0]), periodEnd: addDays(today, -days[1]), scheduledFor: day,
      transferRef: paid ? `TRF-${number.slice(2)}` : null, paidAt: paid ? at(day) : null, paidBy: paid ? FINANCE_ADMIN : null, createdAt: at(addDays(day, -3)),
    });
    let from = plan.lines[0]![0];
    for (const [d, kind, ref, sales] of plan.lines) {
      const day = addDays(today, -d);
      if (kind === 'payout') {
        const amount = balance;
        payouts.push(payout(ref, amount, [from, d + 1], 'paid', day, true));
        open.forEach((e) => (e.settled = true));
        open = [];
        from = d;
        balance -= amount;
        list.push({ id: uuid(++n), kind, orderId: null, orderNumber: null, reference: ref, salesHalalas: 0, commissionHalalas: 0, netHalalas: -amount, balanceAfterHalalas: balance, settled: true, createdAt: at(day) });
        continue;
      }
      const commission = -Math.round((sales * rate) / 10_000);
      balance += sales + commission;
      const e: Entry = {
        id: uuid(++n), kind, orderId: kind === 'sale' ? uuid(n, 'f3') : null, orderNumber: kind === 'sale' ? ref : null, reference: kind === 'refund' ? ref : null,
        salesHalalas: sales, commissionHalalas: commission, netHalalas: sales + commission, balanceAfterHalalas: balance, settled: false, createdAt: at(day),
      };
      open.push(e);
      list.push(e);
    }
    const held = v.status === 'suspended';
    payouts.push(payout(plan.next, balance, [from, 0], held ? 'on_hold' : 'scheduled', thursdayAfter(today), false));
    entries.set(v.id, list);
  }
  return { entries, payouts, today };
}
// The seed is dated: a store from another day starts again.
const store = () => (g.__finance?.today === riyadhToday() ? g.__finance : (g.__finance = seed()));

const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const limited = (token: string) => token.endsWith('-limited');
const ok = <T>(data: T): ApiResult<T> => ({ ok: true, data });
const PAGE = 20;
function page<T>(items: T[], cursor?: string) {
  const start = Number(cursor ?? 0);
  const next = start + PAGE < items.length ? String(start + PAGE) : null;
  return { items: items.slice(start, start + PAGE), nextCursor: next };
}
const dayOfEntry = (e: Entry) => e.createdAt.slice(0, 10);
const within = (r: Partial<Range>) => (e: Entry) => (!r.from || dayOfEntry(e) >= r.from) && (!r.to || dayOfEntry(e) <= r.to);
/** The range asked for (this month by default) and as many days just before it. */
function ranges(q: Partial<Range>) {
  const to = q.to ?? riyadhToday();
  const from = q.from ?? `${to.slice(0, 7)}-01`;
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
  return { now: { from, to }, before: { from: addDays(from, -days), to: addDays(from, -1) }, days };
}
function totals(list: Entry[]) {
  const sales = list.filter((e) => e.kind !== 'payout');
  const salesHalalas = sales.reduce((s, e) => s + e.salesHalalas, 0);
  const commissionHalalas = -sales.reduce((s, e) => s + e.commissionHalalas, 0);
  return { salesHalalas, commissionHalalas, netHalalas: salesHalalas - commissionHalalas, completedOrders: sales.filter((e) => e.kind === 'sale').length };
}
const all = () => [...store().entries.values()].flat();
const myVendor = () => [...mockVendors.values()].find((v) => v.name.en === 'Al Falah Butchery')!;
const balanceOf = (id: string) => store().entries.get(id)?.reduce((s, e) => s + e.netHalalas, 0) ?? 0;
const newestFirst = (a: Entry, b: Entry) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id);

export const mockFinance: FinanceBackend = {
  async summary(token, _lang, q) {
    if (limited(token)) return denied;
    const { now, before } = ranges(q);
    const cur = totals(all().filter(within(now)));
    const prev = totals(all().filter(within(before)));
    const balances = [...store().entries.keys()].map((id) => ({ v: mockVendors.get(id)!, b: balanceOf(id) })).filter((x) => x.b > 0);
    return ok({
      salesHalalas: cur.salesHalalas, commissionHalalas: cur.commissionHalalas, previousSalesHalalas: prev.salesHalalas, previousCommissionHalalas: prev.commissionHalalas,
      vendorDuesHalalas: balances.filter((x) => x.v.status !== 'suspended').reduce((s, x) => s + x.b, 0),
      onHoldHalalas: balances.filter((x) => x.v.status === 'suspended').reduce((s, x) => s + x.b, 0),
    });
  },
  async balances(token, _lang, q) {
    if (limited(token)) return denied;
    const rows: Balance[] = [...store().entries].map(([id, list]) => {
      const v = mockVendors.get(id)!;
      const t = totals(list);
      const balance = balanceOf(id);
      return { vendorId: id, vendorName: v.name, salesHalalas: t.salesHalalas, commissionHalalas: t.commissionHalalas, balanceHalalas: balance, status: v.status === 'suspended' ? 'on_hold' : balance > 0 ? 'ready' : 'nothing_due' };
    });
    return ok(page(rows.filter((r) => !q.status || r.status === q.status).sort((a, b) => b.balanceHalalas - a.balanceHalalas), q.cursor));
  },
  async ledger(token, _lang, id, q) {
    if (limited(token)) return denied;
    const list = store().entries.get(id);
    return list ? ok(page(list.filter(within(q)).sort(newestFirst), q.cursor)) : { ok: false, code: 'NOT_FOUND', status: 404 };
  },
  async payouts(token, _lang, q) {
    if (limited(token)) return denied;
    const rows = store().payouts.filter((p) => (!q.status || p.status === q.status) && (!q.vendorId || p.vendorId === q.vendorId));
    return ok(page([...rows].sort((a, b) => b.scheduledFor.localeCompare(a.scheduledFor) || b.number.localeCompare(a.number)), q.cursor));
  },
  async markPaid(token, _lang, id, body) {
    if (limited(token)) return denied;
    const p = store().payouts.find((x) => x.id === id);
    if (!p) return { ok: false, code: 'NOT_FOUND', status: 404 };
    if (p.status !== 'scheduled') return { ok: false, code: 'PAYOUT_NOT_PAYABLE', status: 409 };
    Object.assign(p, { status: 'paid', transferRef: body.transferRef, paidAt: body.paidAt, paidBy: FINANCE_ADMIN });
    const list = store().entries.get(p.vendorId)!;
    list.forEach((e) => (e.settled = true));
    const balance = balanceOf(p.vendorId) - p.amountHalalas;
    list.push({ id: crypto.randomUUID(), kind: 'payout', orderId: null, orderNumber: null, reference: p.number, salesHalalas: 0, commissionHalalas: 0, netHalalas: -p.amountHalalas, balanceAfterHalalas: balance, settled: true, createdAt: body.paidAt });
    return ok(p);
  },
  async sales(token, _lang, q) {
    if (limited(token)) return denied;
    const { now, days } = ranges(q);
    const list = all().filter(within(now));
    const row = (key: string, es: Entry[], vendorName: Balance['vendorName'] | null = null) => {
      const t = totals(es);
      return { key, vendorName, orders: t.completedOrders, salesHalalas: t.salesHalalas, commissionHalalas: t.commissionHalalas };
    };
    const rows =
      q.groupBy === 'vendor'
        ? [...store().entries].map(([id, es]) => row(id, es.filter(within(now)), mockVendors.get(id)!.name)).filter((r) => r.orders > 0).sort((a, b) => b.salesHalalas - a.salesHalalas)
        : Array.from({ length: days }, (_, i) => addDays(now.from, i)).map((d) => row(d, list.filter((e) => dayOfEntry(e) === d)));
    return ok({ rows, total: row('total', list) });
  },
  async vat(token, _lang, q) {
    if (limited(token)) return denied;
    const { now, days } = ranges(q);
    const rows = Array.from({ length: days }, (_, i) => addDays(now.from, i)).map((date) => {
      const t = totals(all().filter((e) => dayOfEntry(e) === date));
      const vatHalalas = Math.round(t.salesHalalas * 0.15);
      // The mock's refunds stay in the ledger only: none here, so net VAT is the output VAT.
      return { date, orders: t.completedOrders, totalHalalas: Math.round(t.salesHalalas * 1.15), vatHalalas, refundedHalalas: 0, refundedVatHalalas: 0, netVatHalalas: vatHalalas };
    });
    const sum = (key: 'totalHalalas' | 'vatHalalas') => rows.reduce((s, r) => s + r[key], 0);
    return ok({ rows, orders: rows.reduce((s, r) => s + r.orders, 0), totalHalalas: sum('totalHalalas'), vatHalalas: sum('vatHalalas'), refundedHalalas: 0, refundedVatHalalas: 0, netVatHalalas: sum('vatHalalas') });
  },
  async cod(token, _lang, q) {
    if (limited(token)) return denied;
    const t = totals(all().filter(within(ranges(q).now)));
    const collected = Math.round(t.salesHalalas * 0.3);
    return ok({ shipments: Math.ceil(t.completedOrders / 3), collectedHalalas: collected, settledHalalas: Math.round(collected * 0.75), pendingHalalas: collected - Math.round(collected * 0.75) });
  },
  async earnings(token, _lang, q) {
    if (limited(token)) return { ok: false, code: 'FORBIDDEN', status: 403 }; // the owner-only check, as the API
    const v = myVendor();
    const list = store().entries.get(v.id) ?? [];
    const { now, before } = ranges(q);
    const next = store().payouts.find((p) => p.vendorId === v.id && p.status === 'scheduled');
    return ok({
      balanceHalalas: balanceOf(v.id), commissionBasisPoints: v.commissionBasisPoints, current: totals(list.filter(within(now))), previous: totals(list.filter(within(before))),
      nextPayout: next ? { date: next.scheduledFor, amountHalalas: next.amountHalalas } : null,
      payoutAccount: { accountName: PLAN[v.name.en]!.account, ibanLast4: v.ibanMasked?.slice(-4) ?? '' }, payoutDay: 'thursday',
    });
  },
  async entries(token, lang, q) {
    return mockFinance.ledger(token, lang, myVendor().id, q);
  },
  async vendorPayouts(token, lang, q) {
    return mockFinance.payouts(token, lang, { vendorId: myVendor().id, cursor: q.cursor });
  },
  async settings(token) {
    if (limited(token)) return denied;
    return ok({ defaultCommissionBasisPoints: 1200, payoutDay: 'sunday', minPayoutHalalas: 10_000 });
  },
  async updateSettings(token, _lang, body) {
    if (limited(token)) return denied;
    return ok({
      defaultCommissionBasisPoints: body.defaultCommissionBasisPoints,
      payoutDay: body.payoutDay,
      minPayoutHalalas: body.minPayoutHalalas ?? 10_000,
    });
  },
};
