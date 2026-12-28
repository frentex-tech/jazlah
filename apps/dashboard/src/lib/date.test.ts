import assert from 'node:assert/strict';
import { at, slotTime, timeOf } from './date.ts';

// QA N-2: one time format across the dashboard, «2:00 م», noon «12:00 م», no leading zero.
assert.equal(timeOf('2026-12-25T11:00:00Z', 'ar'), '2:00 م');
assert.equal(timeOf('2026-12-25T09:00:00Z', 'ar'), '12:00 م');
assert.equal(timeOf('2026-12-25T06:05:00Z', 'ar'), '9:05 ص');
assert.equal(timeOf('2026-12-25T11:00:00Z', 'en'), '2:00 PM');
assert.equal(at('2026-12-25T11:00:00Z', 'en'), '25 December 2026 · 2:00 PM');
// A slot's wall time (visits.md `HH:mm`, Riyadh) reads as timeOf does.
assert.equal(slotTime('16:00', 'ar'), '4:00 م');
assert.equal(slotTime('09:15', 'ar'), '9:15 ص');
assert.equal(slotTime('00:00', 'ar'), '12:00 ص');
assert.equal(slotTime('12:30', 'en'), '12:30 PM');

// The shared relative formatter (Part 4 DoD): minutes, then hours, then days.
{
  const { since } = await import('./date.ts');
  const now = Date.parse('2026-11-11T07:00:00Z');
  assert.equal(since('2026-11-11T06:48:00Z', 'ar', now), 'قبل 12 دقيقة');
  assert.equal(since('2026-11-11T06:48:00Z', 'en', now), '12 minutes ago');
  assert.equal(since('2026-11-11T05:00:00Z', 'en', now), '2 hours ago');
  assert.equal(since('2026-11-10T07:00:00Z', 'en', now), 'yesterday');
}
