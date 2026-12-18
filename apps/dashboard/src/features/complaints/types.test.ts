import assert from 'node:assert/strict';
import { resolveErrors } from './types.ts';

const note = 'نعتذر عن ذلك';
assert.deepEqual(resolveErrors({ refundHalalas: 43000, note }, 43000), {});
assert.deepEqual(resolveErrors({ refundHalalas: 0, note }, 43000), {});
assert.deepEqual(resolveErrors({ refundHalalas: 43001, note }, 43000), { refund: 'range' });
assert.deepEqual(resolveErrors({ refundHalalas: null, note }, 43000), { refund: 'required' });
assert.deepEqual(resolveErrors({ refundHalalas: 100, note: '' }, 43000), { note: 'required' });
assert.deepEqual(resolveErrors({ refundHalalas: 100, note: 'ab' }, 43000), { note: 'length' });
console.log('complaints: ok');
