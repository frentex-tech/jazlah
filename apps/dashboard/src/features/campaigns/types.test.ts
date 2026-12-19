import assert from 'node:assert/strict';
import { inQuietHours, sendTimeOf } from './types.ts';

// Riyadh = UTC+3: 20:00Z is 23:00 Riyadh, 05:59Z is 08:59, 06:00Z is 09:00.
assert.equal(inQuietHours('2026-12-20T19:59:00Z'), false);
assert.equal(inQuietHours('2026-12-20T20:00:00Z'), true);
assert.equal(inQuietHours('2026-12-21T05:59:00Z'), true);
assert.equal(inQuietHours('2026-12-21T06:00:00Z'), false);
assert.equal(sendTimeOf('2026-12-20T21:30:00Z'), '2026-12-21T06:00:00.000Z'); // 00:30 → 09:00 the same Riyadh day
assert.equal(sendTimeOf('2026-12-20T20:30:00Z'), '2026-12-21T06:00:00.000Z'); // 23:30 → 09:00 the next day
assert.equal(sendTimeOf('2026-12-20T10:00:00Z'), '2026-12-20T10:00:00Z');
console.log('campaigns: ok');
