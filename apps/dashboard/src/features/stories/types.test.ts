import assert from 'node:assert/strict';
import { isLive } from './types.ts';

const now = Date.parse('2026-12-19T12:00:00Z');
assert.equal(isLive({ status: 'approved', expiresAt: '2026-12-19T13:00:00Z', isExpired: false }, now), true);
assert.equal(isLive({ status: 'approved', expiresAt: '2026-12-19T11:00:00Z', isExpired: false }, now), false);
assert.equal(isLive({ status: 'hidden', expiresAt: '2026-12-19T13:00:00Z', isExpired: false }, now), false);
assert.equal(isLive({ status: 'pending', expiresAt: null, isExpired: false }, now), false);
assert.equal(isLive({ status: 'approved', expiresAt: '2026-12-19T13:00:00Z', isExpired: true }, now), false); // the API ended it
