// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. An admin access
// token ending in «-limited» is answered PERMISSION_DENIED.
import type { CampaignsBackend } from './backend';
import { sendTimeOf, type Campaign, type Segment } from './types';

const AUDIENCE = { all: 1284, ordered_within_days: 512, never_ordered: 341, loyalty_tier: 96, city: 730 } as const;
const stats = (targeted = 0, sent = 0, failed = 0, readCount = 0) => ({ targeted, sent, failed, readCount, skipped: { dailyCap: 0, noConsent: 0, unreachable: 0 } });
/** How many consenting customers a segment reaches (the preview and the send agree). */
const reach = (s: { kind: Segment['kind']; days?: number | null }) => (s.kind === 'ordered_within_days' ? Math.min(AUDIENCE.all, 120 + (s.days ?? 0) * 4) : AUDIENCE[s.kind]);
const seg = (s: Segment): Campaign['segment'] => ({ kind: s.kind, days: s.days ?? null, tier: s.tier ?? null, city: s.city ?? null });
const SEEDS: Campaign[] = [
  { id: 'ca000000-0000-4000-8000-000000000001', titleAr: 'عروض الأضحى المبكرة', titleEn: 'Early Adha offers', bodyAr: 'احجز أضحيتك الآن بخصم 15% حتى 20 نوفمبر.', bodyEn: 'Book your Adha sacrifice now with 15% off until 20 November.', segment: seg({ kind: 'all' }), link: null, status: 'sent', scheduledAt: null, sentAt: '2026-11-12T07:00:00.000Z', stats: stats(1284, 1270, 14, 642), createdAt: '2026-11-11T09:00:00.000Z' },
  { id: 'ca000000-0000-4000-8000-000000000002', titleAr: 'اشتقنا لك', titleEn: 'We miss you', bodyAr: 'توصيل مجاني لطلبك القادم هذا الأسبوع.', bodyEn: 'Free delivery on your next order this week.', segment: seg({ kind: 'ordered_within_days', days: 90 }), link: null, status: 'scheduled', scheduledAt: '2027-01-05T07:00:00.000Z', sentAt: null, stats: stats(), createdAt: '2026-12-15T09:00:00.000Z' },
  { id: 'ca000000-0000-4000-8000-000000000003', titleAr: 'لحم طازج للعشاء', titleEn: 'Fresh meat for dinner', bodyAr: 'اطلب قبل الثانية ظهرًا ويصلك اليوم.', bodyEn: 'Order before 2 pm for same-day delivery.', segment: seg({ kind: 'city', city: 'الرياض' }), link: null, status: 'draft', scheduledAt: null, sentAt: null, stats: stats(), createdAt: '2026-12-18T09:00:00.000Z' },
];
const g = globalThis as { __campaigns?: Map<string, Campaign> };
const store = () => (g.__campaigns ??= new Map(SEEDS.map((c) => [c.id, structuredClone(c)])));
const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const missing = { ok: false, code: 'NOT_FOUND', status: 404 } as const;
const limited = (token: string) => token.endsWith('-limited');
const ok = <T>(data: T) => ({ ok: true as const, data: structuredClone(data) });
// As the API (#650): a sent or cancelled campaign says so; otherwise the action's own refusal.
const moved = (status: string, otherwise: string) =>
  ({ ok: false, code: status === 'cancelled' ? 'CAMPAIGN_CANCELLED' : status === 'sending' || status === 'sent' ? 'CAMPAIGN_ALREADY_SENT' : otherwise, status: 409 }) as const;
function draftOf(token: string, id: string) {
  if (limited(token)) return denied;
  const c = store().get(id);
  if (!c) return missing;
  return c.status === 'draft' ? { ok: true as const, data: c } : moved(c.status, 'CAMPAIGN_NOT_EDITABLE');
}

export const mockCampaigns: CampaignsBackend = {
  async list(token, _l, { cursor, limit = 20 }) {
    if (limited(token)) return denied;
    const all = [...store().values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const start = Number(cursor ?? 0);
    return ok({ items: all.slice(start, start + limit), nextCursor: start + limit < all.length ? String(start + limit) : null });
  },
  async get(token, _l, id) {
    if (limited(token)) return denied;
    const c = store().get(id);
    return c ? ok(c) : missing;
  },
  async create(token, _l, body) {
    if (limited(token)) return denied;
    const c: Campaign = { ...body, link: body.link ?? null, id: crypto.randomUUID(), segment: seg(body.segment), status: 'draft', scheduledAt: null, sentAt: null, stats: stats(), createdAt: new Date().toISOString() };
    store().set(c.id, c);
    return ok(c);
  },
  async update(token, _l, id, patch) {
    const r = draftOf(token, id);
    if (!r.ok) return r;
    Object.assign(r.data, patch, patch.segment && { segment: seg(patch.segment) });
    return ok(r.data);
  },
  async remove(token, _l, id) {
    const r = draftOf(token, id);
    if (!r.ok) return r;
    store().delete(id);
    return { ok: true, data: null };
  },
  async send(token, _l, id, { scheduledAt }) {
    const r = draftOf(token, id);
    if (!r.ok) return r;
    if (scheduledAt && Date.parse(scheduledAt) <= Date.now()) return { ok: false, code: 'VALIDATION_FAILED', status: 400, details: [{ field: 'scheduledAt', constraints: ['inFuture'] }] };
    const now = new Date().toISOString();
    const at = sendTimeOf(scheduledAt ?? now);
    const targeted = reach(r.data.segment);
    // Now and outside the quiet hours: sent at once (the API sends in the background; the mock settles immediately).
    // Scheduled: `targeted` stays 0 until sending starts, as the API answers (#1129).
    Object.assign(r.data, at === now ? { status: 'sent', sentAt: now, stats: stats(targeted, targeted) } : { status: 'scheduled', scheduledAt: at, stats: stats() });
    return ok(r.data);
  },
  async cancel(token, _l, id) {
    if (limited(token)) return denied;
    const c = store().get(id);
    if (!c) return missing;
    if (c.status !== 'scheduled') return moved(c.status, 'CAMPAIGN_NOT_CANCELLABLE');
    c.status = 'cancelled';
    return ok(c);
  },
  async preview(token, _l, segment) {
    return limited(token) ? denied : ok({ count: reach(segment) });
  },
};
