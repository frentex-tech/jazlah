import assert from 'node:assert/strict';
import { timeOf } from './date.ts';

// QA N-2: one time format across the dashboard, «2:00 م», noon «12:00 م», no leading zero.
assert.equal(timeOf('2026-12-25T11:00:00Z', 'ar'), '2:00 م');
assert.equal(timeOf('2026-12-25T09:00:00Z', 'ar'), '12:00 م');
assert.equal(timeOf('2026-12-25T06:05:00Z', 'ar'), '9:05 ص');
assert.equal(timeOf('2026-12-25T11:00:00Z', 'en'), '2:00 PM');
