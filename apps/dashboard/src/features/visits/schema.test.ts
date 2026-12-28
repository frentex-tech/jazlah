import assert from 'node:assert/strict';
import { animalBody, RegisterAnimalSchema } from './schema.ts';

const P = '5d4c3b2a-1f0e-4d9c-8b7a-6f5e4d3c2b1a';
const S = '9e8d7c6b-5a4f-4e3d-8c1b-0a9f8e7d6c5b';
const form = { productId: P, sizeId: S, tag: ' SA-4471 ', weight: '38.5', age: '14', price: '2,100', deposit: '500' };

// The contract's request example (animals.md §4.1).
assert.deepEqual(animalBody(form), { body: { productId: P, sizeId: S, tagNumber: 'SA-4471', weightKg: 38.5, ageMonths: 14, agreedPriceHalalas: 210000, depositHalalas: 50000 } });
assert.ok(RegisterAnimalSchema.safeParse((animalBody(form) as { body: unknown }).body).success);
// Optional fields left out; an empty deposit is 0 (no deposit step); Arabic digits.
assert.deepEqual(animalBody({ ...form, weight: '', age: ' ', deposit: '', price: '١٢٠٠' }), { body: { productId: P, sizeId: S, tagNumber: 'SA-4471', agreedPriceHalalas: 120000, depositHalalas: 0 } });
// Deposit = agreed is allowed, above it is not.
assert.ok('body' in animalBody({ ...form, deposit: '2100' }));
assert.deepEqual(animalBody({ ...form, deposit: '2100.01' }), { errors: ['deposit'] });
assert.equal(RegisterAnimalSchema.safeParse({ productId: P, sizeId: S, tagNumber: 'x', agreedPriceHalalas: 100, depositHalalas: 101 }).success, false);
// Every wrong field at once.
assert.deepEqual(animalBody({ productId: P, sizeId: '', tag: ' ', weight: '0', age: '241', price: '0', deposit: 'x' }), { errors: ['product', 'tag', 'weight', 'age', 'price', 'deposit'] });
assert.deepEqual(animalBody({ ...form, weight: '38.55', age: '1.5', tag: 'x'.repeat(33) }), { errors: ['tag', 'weight', 'age'] });
