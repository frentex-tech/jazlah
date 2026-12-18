import assert from 'node:assert/strict';
import { monthOf, newBatchErrors, sold } from './types.ts';

assert.deepEqual(monthOf('2026-12-18'), { from: '2026-12-01', to: '2026-12-31' });
assert.deepEqual(monthOf('2028-02-03'), { from: '2028-02-01', to: '2028-02-29' });
assert.deepEqual(monthOf('2026-11-30'), { from: '2026-11-01', to: '2026-11-30' });
assert.equal(sold({ totalShares: 7, remainingShares: 2 }), 5);
assert.deepEqual(newBatchErrors({ shares: 7, price: 50_000 }), {});
assert.deepEqual(newBatchErrors({ shares: null, price: null }), { shares: 'required', price: 'required' });
assert.deepEqual(newBatchErrors({ shares: 0, price: 99 }), { shares: 'range', price: 'range' });
assert.deepEqual(newBatchErrors({ shares: 101, price: 10_000_001 }), { shares: 'range', price: 'range' });
assert.deepEqual(newBatchErrors({ shares: 2.5, price: 100 }), { shares: 'range' });
console.log('charity: ok');
