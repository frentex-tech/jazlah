// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. The customers
// of the orders mock (same names and mobiles, so a customer's orders are found by mobile); «-limited» is refused.
import type { CustomersBackend } from './backend';
import type { Customer } from './types';

const PAGE = 20;
const SEED: [string, string, number, number, number][] = [
  ['سعد العتيبي', '+966551234567', 24, 682_000, 2],
  ['عبدالله الزهراني', '+966557771290', 3, 51_200, 1],
  ['نورة القحطاني', '+966502228811', 9, 310_500, 2],
  ['فهد الدوسري', '+966543109922', 1, 8_900, 3],
  ['منيرة الشمري', '+966568804410', 3, 86_000, 4],
];
const g = globalThis as { __customers?: Customer[] };
const all = () =>
  (g.__customers ??= SEED.map(([name, phone, ordersCount, totalSpentHalalas, days], i) => ({
    id: `c0570000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`, name, phone, status: 'active', ordersCount, totalSpentHalalas,
    lastOrderAt: new Date(Date.now() - days * 86_400_000).toISOString(), createdAt: '2026-03-14T09:00:00.000Z', email: null,
    walletBalanceHalalas: 16_300, marketingConsent: true, blockedReason: null, blockedAt: null,
    ...(process.env.DASHBOARD_DIALOG_FIXTURES === '1' && i === 1 && {
      status: 'blocked' as const, blockedReason: 'مراجعة الحساب', blockedAt: new Date().toISOString(),
    }),
  })));
const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const notFound = { ok: false, code: 'NOT_FOUND', status: 404 } as const;
const limited = (token: string) => token.endsWith('-limited');
const summary = ({ id, name, phone, status, ordersCount, totalSpentHalalas, lastOrderAt, createdAt }: Customer) => ({ id, name, phone, status, ordersCount, totalSpentHalalas, lastOrderAt, createdAt });

export const mockCustomers: CustomersBackend = {
  async list(token, _l, { status, q, cursor }) {
    if (limited(token)) return denied;
    const digits = q?.replace(/\D/g, '');
    const rows = all().filter((c) => (!status || c.status === status) && (!q || !!c.name?.includes(q.trim()) || (!!digits && c.phone.includes(digits))));
    const start = Number(cursor ?? 0);
    return { ok: true, data: { items: rows.slice(start, start + PAGE).map(summary), nextCursor: start + PAGE < rows.length ? String(start + PAGE) : null } };
  },
  async get(token, _l, id) {
    if (limited(token)) return denied;
    const c = all().find((x) => x.id === id);
    return c ? { ok: true, data: c } : notFound;
  },
  async block(token, _l, id, reason) {
    if (limited(token)) return denied;
    const c = all().find((x) => x.id === id);
    if (!c) return notFound;
    Object.assign(c, { status: 'blocked', blockedReason: reason, blockedAt: new Date().toISOString() });
    return { ok: true, data: c };
  },
  async unblock(token, _l, id) {
    if (limited(token)) return denied;
    const c = all().find((x) => x.id === id);
    if (!c) return notFound;
    Object.assign(c, { status: 'active', blockedReason: null, blockedAt: null });
    return { ok: true, data: c };
  },
};
