import assert from 'node:assert/strict';
import { cancelReason } from './cancel-reason.ts';

assert.deepEqual(cancelReason('occasion_cancelled'), { code: 'occasion_cancelled', text: null });
assert.deepEqual(cancelReason('changed_mind'), { code: 'changed_mind', text: null });
assert.deepEqual(cancelReason('other'), { code: 'other', text: null });
assert.deepEqual(cancelReason('changed_mind: بغيت أغيّر الموعد'), { code: 'changed_mind', text: 'بغيت أغيّر الموعد' });
assert.deepEqual(cancelReason('payment_timeout'), { code: 'system', text: null });
assert.deepEqual(cancelReason('تغيّرت الخطة'), { code: null, text: 'تغيّرت الخطة' });
assert.deepEqual(cancelReason('duplicate'), { code: null, text: 'duplicate' });
assert.deepEqual(cancelReason('Customer asked: no stock'), { code: null, text: 'Customer asked: no stock' });
