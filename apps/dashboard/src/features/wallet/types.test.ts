import assert from 'node:assert/strict';
import { adjustErrors } from './types.ts';

const ok = { amountHalalas: 500, reason: 'تعويض', type: 'credit' as const };
assert.deepEqual(adjustErrors(ok, 0), {});
assert.deepEqual(adjustErrors({ ...ok, amountHalalas: null }, 0), { amount: 'required' });
assert.deepEqual(adjustErrors({ ...ok, amountHalalas: null, typed: true }, 0), { amount: 'invalid' });
assert.deepEqual(adjustErrors({ ...ok, amountHalalas: 0 }, 0), { amount: 'range' });
assert.deepEqual(adjustErrors({ ...ok, type: 'debit' }, 499), { amount: 'insufficient' });
assert.deepEqual(adjustErrors({ ...ok, type: 'debit' }, 500), {});
assert.deepEqual(adjustErrors({ ...ok, reason: ' ' }, 0), { reason: 'required' });
assert.deepEqual(adjustErrors({ ...ok, reason: 'ab' }, 0), { reason: 'length' });
console.log('wallet: ok');
