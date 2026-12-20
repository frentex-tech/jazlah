import assert from 'node:assert/strict';
import { CampaignSchema, emptyDraft, fromDraft, sendBodyOf, toDraft, zodErrors } from './schema.ts';
import type { Campaign } from './types.ts';

const draft = { ...emptyDraft(), titleAr: ' عروض ', titleEn: 'Offers', bodyAr: 'خصم ١٥٪', bodyEn: '15% off' };
// Only the kind's own field is sent; Arabic digits are read.
assert.deepEqual(fromDraft({ ...draft, segment: { ...draft.segment, kind: 'ordered_within_days', days: '٩٠' } }).segment, { kind: 'ordered_within_days', days: 90 });
assert.deepEqual(fromDraft({ ...draft, segment: { ...draft.segment, kind: 'all' } }).segment, { kind: 'all' });
assert.equal(fromDraft(draft).titleAr, 'عروض');
assert.equal(fromDraft(draft).link, null);
assert.ok(CampaignSchema.safeParse(fromDraft(draft)).success);
// Limits land on the API's field paths.
const bad = CampaignSchema.safeParse(fromDraft({ ...draft, titleEn: 'x'.repeat(61), segment: { ...draft.segment, kind: 'city', city: 'ا' } }));
assert.ok(!bad.success);
assert.deepEqual(Object.keys(zodErrors(bad.error)).sort(), ['segment.city', 'titleEn']);
assert.ok(!CampaignSchema.safeParse(fromDraft({ ...draft, segment: { ...draft.segment, kind: 'ordered_within_days', days: '366' } })).success);
// Schedule: Riyadh text → instant; empty: send now.
assert.deepEqual(sendBodyOf({ ...draft, scheduledAt: '2026-12-21T10:00' }), { scheduledAt: '2026-12-21T07:00:00.000Z' });
assert.deepEqual(sendBodyOf(draft), {});
const c: Campaign = { id: 'x', titleAr: 'a', titleEn: 'b', bodyAr: 'c', bodyEn: 'd', segment: { kind: 'loyalty_tier', days: null, tier: 'platinum', city: null }, link: null, status: 'scheduled', scheduledAt: '2026-12-21T07:00:00.000Z', sentAt: null, stats: { targeted: 0, sent: 0, failed: 0, readCount: 0, skipped: { dailyCap: 0, noConsent: 0, unreachable: 0 } }, createdAt: '2026-12-19T07:00:00.000Z' };
assert.equal(toDraft(c).scheduledAt, '2026-12-21T10:00');
assert.deepEqual(fromDraft(toDraft(c)).segment, { kind: 'loyalty_tier', tier: 'platinum' });
console.log('campaigns schema: ok');
