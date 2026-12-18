// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. Seeds follow the
// queue and detail frames (135:52918, 135:54034); an admin access token ending in «-limited» is answered PERMISSION_DENIED.
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockWallet } from '../wallet/backend.mock';
import type { ComplaintsBackend } from './backend';
import type { Assignee, Complaint, ComplaintSummary } from './types';

const PAGE = 10;
const ME: Assignee = { id: '00000000-0000-4000-8000-0000000000a1', name: 'عبدالرحمن' };
const STAFF: Assignee[] = [ME, { id: '00000000-0000-4000-8000-0000000000a2', name: 'ليلى الغامدي' }, { id: '00000000-0000-4000-8000-0000000000a3', name: 'فهد القحطاني' }];
const VENDORS = [
  { id: '00000000-0000-4000-8000-00000000f001', name: { ar: 'أسواق الراعي', en: 'Al Raei Markets' } },
  { id: '00000000-0000-4000-8000-00000000f002', name: { ar: 'مجازر الفلاح', en: 'Al Falah Butchery' } },
];
const PHOTOS = ['/login/vendor.jpg', '/login/admin.jpg', '/login/vendor.jpg']; // placeholders, as the other mocks

function seed(): Complaint[] {
  const ago = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
  const rows: [string, string, 'urgent' | 'normal', number, string, number][] = [
    ['منيرة الشمري', 'لحم غير طازج عند الاستلام', 'urgent', 2, 'وصلني اللحم بلون داكن ورائحة غير طبيعية، وقد تم إغلاق الطلب قبل موعد الذبح المحدد. أرفقت صورًا للمنتج عند الاستلام.', 43000],
    ['سعد العتيبي', 'الوزن أقل من المطلوب', 'normal', 20, 'طلبت نصف ذبيحة ووصل أقل من الوزن المذكور بشكل واضح.', 56000],
    ['نورة الحربي', 'تأخر التوصيل', 'normal', 50, 'وصل الطلب بعد الموعد بثلاث ساعات.', 13200],
  ];
  return rows.map(([name, reason, priority, hours, body, total], i) => ({
    id: `00000000-0000-4000-8000-00000000c${String(i + 1).padStart(3, '0')}`,
    number: `C-${3021 - i}`,
    status: 'open',
    priority,
    reason,
    body,
    createdAt: ago(hours),
    customer: { id: `00000000-0000-4000-8000-00000000d${String(i + 1).padStart(3, '0')}`, name },
    order: { id: `00000000-0000-4000-8000-00000000e${String(i + 1).padStart(3, '0')}`, number: String(10479 - i * 24), totalHalalas: total, paymentMethod: 'card' },
    vendor: VENDORS[i % 2]!,
    photos: i === 0 ? PHOTOS.map((url, n) => ({ id: `p${n}`, url })) : [],
    assignee: i === 0 ? STAFF[1]! : null,
    resolution: null,
  }));
}

const g = globalThis as { __complaints?: Complaint[] };
const state = (g.__complaints ??= seed());
const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const missing = { ok: false, code: 'NOT_FOUND', status: 404 } as const;
const notOpen = { ok: false, code: 'COMPLAINT_NOT_OPEN', status: 409 } as const;
const limited = (token: string) => token.endsWith('-limited');
const ok = <T>(data: T): ApiResult<T> => ({ ok: true, data: structuredClone(data) });
const summary = ({ body: _b, photos: _p, assignee: _a, resolution: _r, ...s }: Complaint): ComplaintSummary => ({ ...s, order: { id: s.order.id, number: s.order.number } });

export const mockComplaints: ComplaintsBackend = {
  async list(token, _lang, q) {
    if (limited(token)) return denied;
    const text = q.q?.trim().toLowerCase();
    const rows = state
      .filter((c) => (!q.status || c.status === q.status) && (!q.vendorId || c.vendor.id === q.vendorId) && (!q.from || c.createdAt.slice(0, 10) >= q.from))
      .filter((c) => !text || [c.number, c.order.number, c.customer.name ?? ''].some((v) => v.toLowerCase().includes(text.replace(/^#/, ''))))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const start = q.cursor ? Number(q.cursor) : 0;
    return ok({ items: rows.slice(start, start + PAGE).map(summary), nextCursor: start + PAGE < rows.length ? String(start + PAGE) : null });
  },
  async get(token, _lang, id) {
    if (limited(token)) return denied;
    const c = state.find((x) => x.id === id);
    return c ? ok(c) : missing;
  },
  async setPriority(token, _lang, id, priority) {
    if (limited(token)) return denied;
    const c = state.find((x) => x.id === id);
    if (!c) return missing;
    c.priority = priority;
    return ok(c);
  },
  async assign(token, _lang, id, staffUserId) {
    if (limited(token)) return denied;
    const c = state.find((x) => x.id === id);
    const s = STAFF.find((x) => x.id === staffUserId);
    if (!c) return missing;
    if (!s) return { ok: false, code: 'VALIDATION_FAILED', status: 400, details: [{ field: 'staffUserId', constraints: ['exists'] }] };
    c.assignee = s;
    return ok(c);
  },
  async resolve(token, lang, id, body) {
    if (limited(token)) return denied;
    const c = state.find((x) => x.id === id);
    if (!c) return missing;
    if (c.status !== 'open') return notOpen;
    if (body.refundHalalas > c.order.totalHalalas) return { ok: false, code: 'VALIDATION_FAILED', status: 400, details: [{ field: 'refundHalalas', constraints: ['max'] }] };
    // A wallet refund shows in the customer's wallet (the wallet mock), as the API's ledger would.
    if (body.refundHalalas > 0 && body.destination === 'wallet') await mockWallet.adjust(token, lang, c.customer.id, crypto.randomUUID(), { type: 'credit', amountHalalas: body.refundHalalas, reason: `استرداد الشكوى ${c.number}` });
    c.status = 'resolved';
    c.resolution = { kind: 'resolved', refundHalalas: body.refundHalalas, destination: body.refundHalalas > 0 ? (body.destination ?? 'card') : null, note: body.note, by: ME, at: new Date().toISOString() };
    return ok(c);
  },
  async reject(token, _lang, id, body) {
    if (limited(token)) return denied;
    const c = state.find((x) => x.id === id);
    if (!c) return missing;
    if (c.status !== 'open') return notOpen;
    c.status = 'rejected';
    c.resolution = { kind: 'rejected', refundHalalas: 0, destination: null, note: body.note, by: ME, at: new Date().toISOString() };
    return ok(c);
  },
  async assignees(token) {
    return limited(token) ? denied : ok(STAFF);
  },
};
