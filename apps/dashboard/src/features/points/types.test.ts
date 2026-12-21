import assert from 'node:assert/strict';
import { pointsErrors, pointsOf } from './types.ts';

assert.equal(pointsOf('1,500'), 1500);
assert.equal(pointsOf('١٥٠٠'), 1500);
assert.equal(pointsOf('1.5'), null);
assert.equal(pointsOf('1,50'), null);
const ok = { points: 500, typed: true, reason: 'تعويض', type: 'credit' as const };
assert.deepEqual(pointsErrors(ok, 0), {});
assert.deepEqual(pointsErrors({ ...ok, points: null, typed: false }, 0), { points: 'required' });
assert.deepEqual(pointsErrors({ ...ok, points: null }, 0), { points: 'invalid' });
assert.deepEqual(pointsErrors({ ...ok, points: 0 }, 0), { points: 'range' });
assert.deepEqual(pointsErrors({ ...ok, type: 'debit' }, 499), { points: 'insufficient' });
assert.deepEqual(pointsErrors({ ...ok, reason: 'ab' }, 0), { reason: 'length' });
console.log('points: ok');
