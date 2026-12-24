import assert from 'node:assert/strict';
import { dayStatus, ordersOf, WeekSchema } from './schema.ts';

const day = { date: '2026-12-25', isOpen: true, isException: false, platformClosed: null, ordersBooked: 0, ordersLimit: 3 };
assert.equal(dayStatus(day), 'open');
assert.equal(dayStatus({ ...day, ordersBooked: 3 }), 'full');
assert.equal(dayStatus({ ...day, isOpen: false, ordersBooked: 3 }), 'closed');
assert.equal(dayStatus({ ...day, platformClosed: 'both' }), 'platform');
assert.equal(dayStatus({ ...day, platformClosed: 'delivery' }), 'open');

assert.equal(ordersOf(' ', 5), null);
assert.equal(ordersOf('5', 5), 5);
for (const bad of ['0', '6', '-1', '1.5', 'x']) assert.equal(ordersOf(bad, 5), undefined);

assert.ok(WeekSchema.safeParse({ closedWeekdays: [5, 6], ordersPerDay: null }).success);
assert.ok(!WeekSchema.safeParse({ closedWeekdays: [5, 5], ordersPerDay: null }).success);
assert.ok(!WeekSchema.safeParse({ closedWeekdays: [7], ordersPerDay: null }).success);
