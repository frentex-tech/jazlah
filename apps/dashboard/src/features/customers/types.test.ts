import assert from 'node:assert/strict';
import { averageOrder } from './types.ts';

assert.equal(averageOrder({ ordersCount: 0, totalSpentHalalas: 0 }), null);
assert.equal(averageOrder({ ordersCount: 24, totalSpentHalalas: 682_000 }), 28_417);
console.log('customers: ok');
