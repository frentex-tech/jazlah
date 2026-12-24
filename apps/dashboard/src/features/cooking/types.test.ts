import assert from 'node:assert/strict';
import { riyadhClock } from '../kitchens/time.ts';
import { STATUS_TONE } from '../kitchen-board/types.ts';
import { type AdminCookingJob, dueDay, itemSummary, KPI_ORDER, meatSentErrors, orderTypeOf, rowActions } from './types.ts';

assert.deepEqual(KPI_ORDER.map((k) => k.key), ['unassigned', 'meatPreparing', 'atKitchen', 'readyForPickup']);
assert.deepEqual(KPI_ORDER.map((k) => k.tone), ['danger', 'warning', 'info', 'success']);
assert.equal(STATUS_TONE.unassigned, 'danger');
assert.equal(STATUS_TONE.meat_preparing, 'warning');
assert.equal(STATUS_TONE.ready, 'success');

assert.deepEqual(rowActions('unassigned', 'cooked'), ['assign', 'reschedule']);
assert.deepEqual(rowActions('meat_preparing', 'adha'), ['reassign', 'meatSent', 'reschedule']);
assert.deepEqual(rowActions('cooking', 'cooked'), ['view', 'reschedule']);
// No order type from the API yet: no «إعادة جدولة» (an Adha job would miss its slot).
assert.deepEqual(rowActions('assigned'), ['reassign']);
// §5.7: no «إعادة جدولة» once the food is ready, picked up or the job cancelled.
for (const s of ['ready', 'picked_up', 'cancelled'] as const) assert.deepEqual(rowActions(s, 'cooked'), ['view']);

const dish = (ar: string) => ({ dish: { id: ar, name: { ar, en: ar } }, quantity: 1, servings: 4, notes: null });
assert.deepEqual(itemSummary([dish('مندي لحم')], 'ar'), { name: 'مندي لحم', more: 0 });
assert.deepEqual(itemSummary([dish('مندي لحم'), dish('كبسة لحم'), dish('مظبي')], 'ar'), { name: 'مندي لحم', more: 2 });

// Riyadh is UTC+3: 22:30 UTC on the 23rd is already the 24th.
assert.equal(dueDay('2026-12-23T22:30:00.000Z', '2026-12-24'), 'today');
assert.equal(dueDay('2026-12-25T09:30:00.000Z', '2026-12-24'), 'tomorrow');
assert.equal(dueDay('2026-12-31T09:30:00.000Z', '2026-12-30'), 'tomorrow');
assert.equal(dueDay('2026-12-26T09:30:00.000Z', '2026-12-24'), 'other');
assert.equal(riyadhClock('2026-12-24T09:30:00.000Z', 'ar'), '12:30 ظهرًا');
assert.equal(riyadhClock('2026-12-24T06:00:00.000Z', 'ar'), '9:00 صباحًا');
assert.equal(riyadhClock('2026-12-24T09:30:00.000Z', 'en'), '12:30 PM');

assert.deepEqual(meatSentErrors(' سعد ', '0551234567'), { name: false, phone: false });
assert.deepEqual(meatSentErrors('س', '0451234567'), { name: true, phone: true });
assert.deepEqual(meatSentErrors('x'.repeat(81), '551234567'), { name: true, phone: false });
// The order type the API is to send (not in the schema yet): read when present, null otherwise.
assert.equal(orderTypeOf({ orderType: 'adha' } as unknown as AdminCookingJob), 'adha');
assert.equal(orderTypeOf({} as AdminCookingJob), null);
console.log('cooking: ok');
