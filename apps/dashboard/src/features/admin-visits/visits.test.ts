import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { refundOf, STATUS_BADGE, timelineOf } from './format.ts';
import { rangeOk, VisitQuerySchema } from './schema.ts';
import { STATUSES } from './types.ts';

const messages = (lang: string) => JSON.parse(readFileSync(new URL(`../../../messages/${lang}.json`, import.meta.url), 'utf8')).adminVisits;

// §2: the client texts, exactly, and a badge for each status.
assert.deepEqual(messages('ar').statuses, { pending_payment: 'بانتظار الدفع', booked: 'مؤكدة', checked_in: 'تم الحضور', completed: 'تمت الزيارة', cancelled: 'ملغاة', no_show: 'لم يحضر', expired: 'انتهت مهلة الدفع' });
assert.deepEqual(messages('en').statuses, { pending_payment: 'Awaiting payment', booked: 'Booked', checked_in: 'Checked in', completed: 'Visit done', cancelled: 'Cancelled', no_show: 'No-show', expired: 'Payment expired' });
assert.deepEqual(Object.keys(STATUS_BADGE).sort(), [...STATUSES].sort());
// Arabic plural forms for the visitors count (1 زائر, 2 زائران, 3–10 زوار, 11+).
for (const form of ['one {زائر واحد}', 'two {زائران}', 'few {# زوار}', 'many {# زائرًا}', 'other {# زائر}']) assert.ok(messages('ar').visitors.includes(form), form);

// §5.4 query: the 7 statuses, a vendor uuid, days, and a range of at most 31 days (§5.3).
const parse = (q: Record<string, string>) => VisitQuerySchema.safeParse(q).success;
assert.ok(parse({}));
assert.ok(parse({ status: 'no_show', vendorId: '6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060', from: '2027-01-01', to: '2027-02-01' }));
assert.ok(!parse({ status: 'refunded' }));
assert.ok(!parse({ vendorId: 'abc' }));
assert.ok(!parse({ from: '2027-1-1' }));
assert.ok(!parse({ from: '2027-01-01', to: '2027-02-02' })); // 32 days
assert.ok(!parse({ from: '2027-01-10', to: '2027-01-09' }));
assert.ok(rangeOk('2027-01-10', '') && rangeOk('', '2027-01-10') && rangeOk('2027-01-10', '2027-01-10'));

// §3.4: refund info on cancelled and expired only.
assert.deepEqual(refundOf({ status: 'cancelled', refundHalalas: 5000, refundStatus: 'pending' }), { halalas: 5000, status: 'pending' });
assert.deepEqual(refundOf({ status: 'expired', refundHalalas: 0, refundStatus: null }), { halalas: 0, status: null });
assert.equal(refundOf({ status: 'booked', refundHalalas: null, refundStatus: null }), null);
assert.equal(refundOf({ status: 'no_show', refundHalalas: 0, refundStatus: null }), null);

// The timeline: the moments the booking has, in time order.
const none = { createdAt: '2027-01-02T10:00:05.000Z', bookedAt: null, checkedInAt: null, completedAt: null, cancelledAt: null, noShowAt: null };
assert.deepEqual(timelineOf({ ...none, bookedAt: '2027-01-02T10:01:12.000Z', cancelledAt: '2027-01-04T09:00:00.000Z' }).map((s) => s.key), ['createdAt', 'bookedAt', 'cancelledAt']);
assert.deepEqual(timelineOf(none).map((s) => s.key), ['createdAt']);
console.log('visits: ok');
