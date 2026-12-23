import assert from 'node:assert/strict';
import type { KitchenJob } from '../kitchens/contract.tmp.ts';
import { riyadhClock } from '../kitchens/time.ts';
import { ACTION_OF, byColumn, dayWord, dishOf, lateOf, meatOf, rangeOf, stepsOf } from './types.ts';

const none = { assignedAt: null, meatPreparingAt: null, meatSentAt: null, meatReceivedAt: null, cookingAt: null, readyAt: null, pickedUpAt: null, deliveredAt: null, cancelledAt: null };
const job = (over: Partial<KitchenJob>): KitchenJob => ({
  id: 'j', orderNumber: 'JZ-261224-0042', status: 'meat_sent', boardColumn: 'new', items: [{ dish: { id: 'd', name: { ar: 'مندي لحم', en: 'Lamb mandi' } }, quantity: 4, servings: 16, notes: null }],
  quantity: 4, servings: 16, dueAt: '2026-12-24T09:30:00.000Z', customerNotes: null, vendorName: { ar: 'جزلة', en: 'Jazlah' }, occasionTypeName: null,
  meatCourier: null, courier: null, timestamps: none, lateMinutes: null, ...over,
});

// Riyadh days: 2026-12-24T22:30Z is already the 25th in Riyadh.
assert.deepEqual(rangeOf('2026-12-24'), { from: '2026-12-24', to: '2026-12-30' });
assert.equal(dayWord('2026-12-24T09:30:00Z', '2026-12-24'), 'today');
assert.equal(dayWord('2026-12-24T22:30:00Z', '2026-12-24'), 'tomorrow');
assert.equal(dayWord('2026-12-23T09:30:00Z', '2026-12-24'), 'yesterday');
assert.equal(dayWord('2026-12-27T09:30:00Z', '2026-12-24'), 'other');
assert.equal(riyadhClock('2026-12-24T09:30:00Z', 'ar', true), '12:30 ظهرًا');
assert.equal(riyadhClock('2026-12-24T06:40:00Z', 'ar', true), '9:40 صباحًا');
assert.equal(riyadhClock('2026-12-24T06:52:00Z', 'ar', false), '9:52 ص');
assert.equal(riyadhClock('2026-12-24T09:30:00Z', 'en', true), '12:30 PM');

// Columns come from boardColumn only, sorted by dueAt; null (cancelled) is left off.
const cols = byColumn([job({ id: 'b', dueAt: '2026-12-24T10:00:00Z' }), job({ id: 'a' }), job({ id: 'c', boardColumn: 'handed_over' }), job({ id: 'x', boardColumn: null, status: 'cancelled' })]);
assert.deepEqual(cols.new.map((j) => j.id), ['a', 'b']);
assert.deepEqual(cols.handed_over.map((j) => j.id), ['c']);
assert.equal(cols.cooking.length + cols.ready.length, 0);

// D-6 late label.
assert.deepEqual(lateOf({ status: 'picked_up', lateMinutes: 0 }), { key: 'onTime', count: 0 });
assert.deepEqual(lateOf({ status: 'picked_up', lateMinutes: 18 }), { key: 'late', count: 18 });
assert.deepEqual(lateOf({ status: 'cancelled', lateMinutes: null }), { key: 'cancelled', count: 0 });
assert.deepEqual(lateOf({ status: 'cooking', lateMinutes: null }), { key: 'none', count: 0 });

// The main action per status (§3); none before the meat is sent.
assert.equal(ACTION_OF.meat_sent, 'start');
assert.equal(ACTION_OF.received, 'cooking');
assert.equal(ACTION_OF.cooking, 'ready');
assert.equal(ACTION_OF.ready, 'request-courier');
assert.equal(ACTION_OF.assigned, undefined);
assert.equal(ACTION_OF.meat_preparing, undefined);
assert.equal(ACTION_OF.picked_up, undefined);

// Timeline and meat line.
const steps = stepsOf(job({ timestamps: { ...none, assignedAt: '2026-12-24T05:15:00Z', meatSentAt: '2026-12-24T06:40:00Z' } }));
assert.deepEqual(steps.map((s) => [s.key, s.at !== null]), [['assigned', true], ['meatSent', true], ['meatReceived', false], ['cooking', false], ['ready', false], ['pickedUp', false]]);
assert.deepEqual(meatOf(job({ meatCourier: { name: 'فهد', phone: '+966500000000' } })), { key: 'onTheWay', name: 'فهد' });
assert.deepEqual(meatOf(job({ status: 'assigned' })), { key: 'preparing' });
assert.deepEqual(meatOf(job({ status: 'cooking', timestamps: { ...none, meatReceivedAt: '2026-12-24T06:40:00Z' } })), { key: 'arrived', at: '2026-12-24T06:40:00Z' });

// Dish line: the first item, «+N» for the rest.
const two = job({ items: [...job({}).items, { dish: { id: 'k', name: { ar: 'كبسة لحم', en: 'Lamb kabsa' } }, quantity: 2, servings: 8, notes: null }] });
assert.deepEqual(dishOf(two, 'ar'), { dish: 'مندي لحم', count: 4, more: 1 });
assert.deepEqual(dishOf(job({}), 'en'), { dish: 'Lamb mandi', count: 4, more: 0 });
console.log('kitchen-board: ok');
