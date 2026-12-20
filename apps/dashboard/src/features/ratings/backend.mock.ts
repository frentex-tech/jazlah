// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. Ratings of the
// approved stores of the admin vendors mock, newest first; an admin access token ending in «-limited» is PERMISSION_DENIED.
import { mockVendors } from '@/features/admin-vendors/backend.mock';
import type { ApiResult } from '@/lib/auth/panel-session';
import type { RatingsBackend } from './backend';
import type { Rating } from './types';

const PAGE = 10;
const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const limited = (token: string) => token.endsWith('-limited');
const ok = <T,>(data: T): ApiResult<T> => ({ ok: true, data });

// [author, order stars, store stars, delivery stars, comment, hours ago]
const SEEDS: [string, number, number, number | null, string | null, number][] = [
  ['منيرة الشمري', 5, 5, 5, 'لحم طازج والتغليف ممتاز، وصل في الموعد.', 2],
  ['سعد العتيبي', 1, 1, 2, 'كلام مسيء عن المتجر وصاحبه لا يليق بالنشر.', 5],
  ['نورة الحربي', 4, 4, null, null, 9],
  ['فهد القحطاني', 2, 2, 3, 'الوزن أقل من المطلوب بشكل واضح.', 20],
  ['هند السبيعي', 5, 4, 5, 'ممتاز كالعادة.', 30],
  ['خالد الدوسري', 3, 3, 4, 'جيد لكن التقطيع لم يكن كما طلبت.', 48],
];

const g = globalThis as { __ratings?: Rating[] };
function seed(): Rating[] {
  const stores = [...mockVendors.values()].slice(0, 3);
  return SEEDS.map(([authorName, orderStars, vendorStars, deliveryStars, comment, hours], i) => ({
    id: `7a000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
    orderId: `7b000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
    orderNumber: `JZ-261218-${String(40 + i).padStart(4, '0')}`,
    vendorId: stores[i % stores.length]!.id,
    customerId: `7c000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
    authorName, orderStars, vendorStars, deliveryStars, comment,
    isHidden: false, hiddenReason: null, hiddenAt: null,
    createdAt: new Date(Date.now() - hours * 3_600_000).toISOString(),
  }));
}
const store = () => (g.__ratings ??= seed());

export const mockRatings: RatingsBackend = {
  async list(token, _lang, q) {
    if (limited(token)) return denied;
    const rows = store().filter((r) => (!q.vendorId || r.vendorId === q.vendorId) && (!q.hidden || String(r.isHidden) === q.hidden) && (!q.maxStars || r.vendorStars <= q.maxStars));
    const start = q.cursor ? Number(q.cursor) : 0;
    const items = rows.slice(start, start + PAGE);
    return ok({ items, nextCursor: start + PAGE < rows.length ? String(start + PAGE) : null });
  },
  async hide(token, _lang, id, reason) {
    if (limited(token)) return denied;
    const r = store().find((x) => x.id === id);
    if (!r) return { ok: false, code: 'NOT_FOUND', status: 404 };
    if (!r.isHidden) Object.assign(r, { isHidden: true, hiddenReason: reason, hiddenAt: new Date().toISOString() });
    return ok(r);
  },
  async unhide(token, _lang, id) {
    if (limited(token)) return denied;
    const r = store().find((x) => x.id === id);
    if (!r) return { ok: false, code: 'NOT_FOUND', status: 404 };
    Object.assign(r, { isHidden: false, hiddenReason: null, hiddenAt: null });
    return ok(r);
  },
};
