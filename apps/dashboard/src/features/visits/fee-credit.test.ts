import assert from 'node:assert/strict';
import { feeCreditOf } from './fee-credit.ts';

const b = { feeCreditAvailable: true, feeCreditHalalas: 0, status: 'booked' as const, animals: undefined };
const animal = { id: 'a', number: 'AN-000001', status: 'deposit_paid' as const, tagNumber: 'SA-1', agreedPriceHalalas: 150000 };

assert.equal(feeCreditOf({ ...b, feeCreditAvailable: false, feeCreditHalalas: 5000, status: 'checked_in' }), 'off');
assert.equal(feeCreditOf({ ...b, status: 'cancelled' }), 'none'); // refunded: no longer «متاح»
assert.equal(feeCreditOf({ ...b, status: 'no_show' }), 'none');
assert.equal(feeCreditOf(b), 'later');
assert.equal(feeCreditOf({ ...b, status: 'checked_in', feeCreditHalalas: 5000, animals: [] }), 'now');
assert.equal(feeCreditOf({ ...b, status: 'checked_in', animals: [animal] }), 'used');
assert.equal(feeCreditOf({ ...b, status: 'checked_in', feeCreditHalalas: 5000, animals: [animal] }), 'now'); // that animal took none (deposit = price)
assert.equal(feeCreditOf({ ...b, status: 'completed', animals: [] }), 'ended'); // lapsed after 7 days
console.log('fee-credit ok');
