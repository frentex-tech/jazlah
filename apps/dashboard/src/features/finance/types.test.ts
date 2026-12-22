import assert from 'node:assert/strict';
import { changeOf, csvOf, entryBadge, entryRef, periodOf, rangeOf, weekdayOf } from './types.ts';

assert.deepEqual(rangeOf('month', '2026-11-11'), { from: '2026-11-01', to: '2026-11-11' });
assert.deepEqual(rangeOf('week', '2026-11-03'), { from: '2026-10-28', to: '2026-11-03' });
assert.deepEqual(rangeOf('lastMonth', '2026-11-11'), { from: '2026-10-01', to: '2026-10-31' });
assert.deepEqual(rangeOf('lastMonth', '2026-01-15'), { from: '2025-12-01', to: '2025-12-31' });
assert.deepEqual(rangeOf('lastMonth', '2026-03-31'), { from: '2026-02-01', to: '2026-02-28' });

assert.equal(changeOf(109, 100), 9);
assert.equal(changeOf(95, 100), -5);
assert.equal(changeOf(10, 0), null);
assert.equal(changeOf(-50, -100), 50);

assert.deepEqual(entryBadge({ kind: 'sale', settled: true, reference: null }), { type: 'success', key: 'settled' });
assert.deepEqual(entryBadge({ kind: 'sale', settled: false, reference: null }), { type: 'warning', key: 'pending' });
assert.deepEqual(entryBadge({ kind: 'refund', settled: false, reference: 'C-2031' }), { type: 'danger', key: 'complaintRefund' });
assert.deepEqual(entryBadge({ kind: 'refund', settled: false, reference: 'cancelled' }), { type: 'danger', key: 'refund' });
assert.equal(entryBadge({ kind: 'payout', settled: true, reference: 'P-0318' }).key, 'payout');

assert.equal(entryRef({ orderNumber: '10478', reference: null }), '#10478');
assert.equal(entryRef({ orderNumber: null, reference: 'P-0318' }), '#P-0318');
assert.equal(entryRef({ orderNumber: null, reference: null }), '—');

assert.equal(csvOf([['a', 1], ['ب"ج', null]]), '\uFEFF"a","1"\r\n"ب""ج",""');

assert.equal(periodOf('2026-11-03', '2026-11-09', 'ar'), '3 – 9 نوفمبر');
assert.equal(periodOf('2026-10-27', '2026-11-02', 'ar'), '27 أكتوبر – 2 نوفمبر');
assert.equal(periodOf('2026-10-27', '2026-11-02', 'en'), '27 October – 2 November');
assert.equal(weekdayOf('2026-11-12', 'ar'), 'الخميس 12 نوفمبر 2026');

import { halalasToSar, sarToHalalas } from './types.ts';
assert.equal(sarToHalalas('100'), 10_000);
assert.equal(sarToHalalas('100.50'), 10_050);
assert.equal(sarToHalalas('0'), 0);
assert.equal(sarToHalalas('-5'), null);
assert.equal(sarToHalalas('12.345'), null);
assert.equal(halalasToSar(10_000), '100.00');
