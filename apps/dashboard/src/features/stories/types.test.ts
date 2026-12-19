import assert from 'node:assert/strict';
import { isLive } from './types.ts';

const now = Date.parse('2026-12-19T12:00:00Z');
assert.equal(isLive({ status: 'approved', expiresAt: '2026-12-19T13:00:00Z' }, now), true);
assert.equal(isLive({ status: 'approved', expiresAt: '2026-12-19T11:00:00Z' }, now), false);
assert.equal(isLive({ status: 'hidden', expiresAt: '2026-12-19T13:00:00Z' }, now), false);
assert.equal(isLive({ status: 'pending', expiresAt: null }, now), false);
