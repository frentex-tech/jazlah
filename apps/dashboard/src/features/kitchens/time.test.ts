import assert from 'node:assert/strict';
import { riyadhClock } from './time.ts';

// Riyadh is UTC+3.
assert.equal(riyadhClock('2026-12-24T02:30:00Z', 'ar'), '5:30 صباحًا');
assert.equal(riyadhClock('2026-12-24T08:30:00Z', 'ar'), '11:30 صباحًا');
assert.equal(riyadhClock('2026-12-24T09:00:00Z', 'ar'), '12:00 ظهرًا'); // noon is «ظهرًا», never «مساءً» (QA N-2)
assert.equal(riyadhClock('2026-12-24T09:30:00Z', 'ar'), '12:30 ظهرًا');
assert.equal(riyadhClock('2026-12-24T10:00:00Z', 'ar'), '1:00 ظهرًا');
assert.equal(riyadhClock('2026-12-24T13:15:00Z', 'ar'), '4:15 عصرًا');
assert.equal(riyadhClock('2026-12-24T16:40:00Z', 'ar'), '7:40 مساءً');
assert.equal(riyadhClock('2026-12-24T21:05:00Z', 'ar'), '12:05 صباحًا');
assert.equal(riyadhClock('2026-12-24T06:52:00Z', 'ar', false), '9:52 ص');
assert.equal(riyadhClock('2026-12-24T09:30:00Z', 'en'), '12:30 PM');
console.log('kitchens time: ok');
