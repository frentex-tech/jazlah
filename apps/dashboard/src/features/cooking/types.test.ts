import assert from 'node:assert/strict';
import { clockOf, dueDay, itemSummary, KPI_GROUP, KPI_ORDER, meatSentErrors, rowActions, STATUS_BADGE } from './types.ts';

assert.deepEqual(KPI_ORDER.map((k) => k.key), ['unassigned', 'meatPreparing', 'atKitchen', 'readyForPickup']);
assert.deepEqual(KPI_ORDER.map((k) => k.tone), ['danger', 'warning', 'info', 'success']);
const groups = Object.entries(KPI_GROUP).reduce<Record<string, string[]>>((a, [s, g]) => ((a[g ?? 'none'] ??= []).push(s), a), {});
assert.deepEqual(groups, {
  unassigned: ['unassigned'], meatPreparing: ['assigned', 'meat_preparing'], atKitchen: ['meat_sent', 'received', 'cooking'],
  readyForPickup: ['ready'], none: ['picked_up', 'cancelled'],
});
assert.equal(STATUS_BADGE.unassigned, 'danger');
assert.equal(STATUS_BADGE.meat_preparing, 'warning');
assert.equal(STATUS_BADGE.ready, 'success');

assert.deepEqual(rowActions('unassigned'), ['assign']);
assert.deepEqual(rowActions('meat_preparing'), ['reassign', 'meatSent']);
assert.deepEqual(rowActions('cooking'), ['view']);

const dish = (ar: string) => ({ dish: { id: ar, name: { ar, en: ar } }, quantity: 1, servings: 4, notes: null });
assert.deepEqual(itemSummary([dish('مندي لحم')], 'ar'), { name: 'مندي لحم', more: 0 });
assert.deepEqual(itemSummary([dish('مندي لحم'), dish('كبسة لحم'), dish('مظبي')], 'ar'), { name: 'مندي لحم', more: 2 });

// Riyadh is UTC+3: 22:30 UTC on the 23rd is already the 24th.
assert.equal(dueDay('2026-12-23T22:30:00.000Z', '2026-12-24'), 'today');
assert.equal(dueDay('2026-12-25T09:30:00.000Z', '2026-12-24'), 'tomorrow');
assert.equal(dueDay('2026-12-31T09:30:00.000Z', '2026-12-30'), 'tomorrow');
assert.equal(dueDay('2026-12-26T09:30:00.000Z', '2026-12-24'), 'other');
assert.equal(clockOf('2026-12-24T09:30:00.000Z', 'ar'), '12:30 ظهرًا');
assert.equal(clockOf('2026-12-24T06:00:00.000Z', 'ar'), '9:00 صباحًا');
assert.equal(clockOf('2026-12-24T09:30:00.000Z', 'en'), '12:30 PM');

assert.deepEqual(meatSentErrors(' سعد ', '0551234567'), { name: false, phone: false });
assert.deepEqual(meatSentErrors('س', '0451234567'), { name: true, phone: true });
assert.deepEqual(meatSentErrors('x'.repeat(81), '551234567'), { name: true, phone: false });
console.log('cooking: ok');
