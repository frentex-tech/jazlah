import assert from 'node:assert/strict';
import { exportRangeError, withBom } from './types.ts';

assert.equal(exportRangeError('2026-12-01', '2026-12-31'), null);
assert.equal(exportRangeError('2026-12-01', '2027-01-01'), 'maxRange'); // 32 days, both included
assert.equal(exportRangeError('2028-02-01', '2028-03-02'), null); // 31 days over a leap day
assert.equal(exportRangeError('2026-12-10', '2026-12-09'), 'order');
assert.equal(exportRangeError('', '2026-12-09'), 'required');
assert.equal(withBom('a,b'), '\uFEFFa,b');
assert.equal(withBom('\uFEFFa,b'), '\uFEFFa,b');
console.log('orders export: ok');
