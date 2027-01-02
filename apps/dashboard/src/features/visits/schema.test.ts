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
// Up to 1,000,000 SAR, as the API.
assert.ok('body' in animalBody({ ...form, price: '1000000' }));
assert.deepEqual(animalBody({ ...form, price: '1000000.01' }), { errors: ['price'] });
// Every wrong field at once.
assert.deepEqual(animalBody({ productId: P, sizeId: '', tag: ' ', weight: '0', age: '241', price: '0', deposit: 'x' }), { errors: ['product', 'tag', 'weight', 'age', 'price', 'deposit'] });
assert.deepEqual(animalBody({ ...form, weight: '38.55', age: '1.5', tag: 'x'.repeat(33) }), { errors: ['tag', 'weight', 'age'] });

// Visit settings (visits.md §5.3): fee 0–1,000 SAR, farm in Saudi Arabia or none at all.
{
  const { settingsBody } = await import('./schema.ts');
  const s = { fee: '50', credit: true, noFarm: false, latitude: ' 24.7136', longitude: '٤٦٫٦٧٥٣', address: ' مزرعة الخير ', instructionsAr: '', instructionsEn: ' ' };
  assert.deepEqual(settingsBody(s), { body: { visitFeeHalalas: 5000, feeCreditAvailable: true, farm: { latitude: 24.7136, longitude: 46.6753, address: 'مزرعة الخير', instructions: null } } });
  assert.deepEqual(settingsBody({ ...s, fee: '0', noFarm: true, latitude: 'x' }), { body: { visitFeeHalalas: 0, feeCreditAvailable: true, farm: null } });
  assert.ok('body' in settingsBody({ ...s, fee: '1,000' }));
  assert.deepEqual(settingsBody({ ...s, fee: '1000.01', latitude: '15.9', longitude: '56.1', address: 'x' }), { errors: ['fee', 'latitude', 'longitude', 'address'] });
  // Arrival instructions: either side alone, trimmed; over 500 refused.
  const one = settingsBody({ ...s, instructionsAr: ' ادخل من البوابة ' });
  assert.deepEqual('body' in one && one.body.farm?.instructions, { ar: 'ادخل من البوابة', en: null });
  assert.deepEqual(settingsBody({ ...s, instructionsAr: 'x'.repeat(501), instructionsEn: 'y'.repeat(501) }), { errors: ['instructionsAr', 'instructionsEn'] });
}
