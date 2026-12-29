import assert from 'node:assert/strict';
import { quoteTotals, vatOf } from './money.mock.ts';
import { readFileSync } from 'node:fs';
import { adminActions, coveredByAnimal, windowsError } from './types.ts';

// §3: quote from needs_quote and expired; reject before any payment; nothing after.
assert.deepEqual(adminActions('needs_quote'), ['quote', 'reject']);
assert.deepEqual(adminActions('quoted'), ['reject']);
assert.deepEqual(adminActions('accepted'), ['reject']);
assert.deepEqual(adminActions('expired'), ['quote', 'reject']);
for (const s of ['deposit_paid', 'scheduled', 'fulfilled', 'cancelled'] as const) assert.deepEqual(adminActions(s), []);

// §4.4 Ex B: 118,000 × 8 + 49,567 + 5,000; VAT inside, half up; deposit 30% half up, the balance the rest.
assert.deepEqual(quoteTotals([{ quantity: 8, cookExtraHalalas: 0 }], { carcassUnitHalalas: 118_000, servicesHalalas: 49_567, deliveryHalalas: 5_000 }, 30), { quoted: 998_567, vat: 130_248, deposit: 299_570, balance: 698_997 });
// Ex A and Ex C VAT; Ex C's cook extra is added per line, the deposit at 25%.
assert.equal(vatOf(302_500), 39_457);
assert.deepEqual(quoteTotals([{ quantity: 3, cookExtraHalalas: 18_000 }], { carcassUnitHalalas: 90_000, servicesHalalas: 0, deliveryHalalas: 0 }, 25), { quoted: 288_000, vat: 37_565, deposit: 72_000, balance: 216_000 });

// §9 arrival windows.
const w = (start: string, end: string) => ({ start, end });
assert.equal(windowsError([w('08:00', '10:00'), w('12:00', '14:00'), w('17:00', '19:00')]), null);
assert.deepEqual(windowsError([]), { index: null, error: 'count' });
assert.deepEqual(windowsError(Array.from({ length: 7 }, (_, i) => w(`0${i}:00`, `0${i}:30`))), { index: null, error: 'count' });
assert.deepEqual(windowsError([w('8:00', '10:00')]), { index: 0, error: 'time' });
assert.deepEqual(windowsError([w('10:00', '10:00')]), { index: 0, error: 'order' });
assert.deepEqual(windowsError([w('12:00', '14:00'), w('08:00', '12:30')]), { index: 0, error: 'overlap' });
assert.equal(windowsError([w('08:00', '10:00'), w('10:00', '12:00')]), null); // touching is not overlapping
console.log('occasions: ok');

// #1068: OCCASION_QUOTE_COVERED_BY_ANIMAL maps to its own text with the prepaid amount; other codes are left alone.
assert.equal(coveredByAnimal({ code: 'OCCASION_QUOTE_COVERED_BY_ANIMAL', details: { prepaidHalalas: 155_000 } }), 155_000);
assert.equal(coveredByAnimal({ code: 'OCCASION_QUOTE_COVERED_BY_ANIMAL', details: { prepaidHalalas: 0 } }), 0);
assert.equal(coveredByAnimal({ code: 'OCCASION_QUOTE_COVERED_BY_ANIMAL' }), null);
assert.equal(coveredByAnimal({ code: 'OCCASION_QUOTE_COVERED_BY_ANIMAL', details: { prepaidHalalas: '155000' } }), null);
assert.equal(coveredByAnimal({ code: 'QUOTE_NOT_ALLOWED', details: { prepaidHalalas: 155_000 } }), undefined);
for (const lang of ['ar', 'en']) {
  const text = JSON.parse(readFileSync(new URL(`../../../messages/${lang}.json`, import.meta.url), 'utf8')).occasions.detail.errors.coveredByAnimal as string;
  assert.ok(text.includes('{amount}'), `${lang} coveredByAnimal names the amount`);
}
assert.equal(
  JSON.parse(readFileSync(new URL('../../../messages/ar.json', import.meta.url), 'utf8')).occasions.detail.errors.coveredByAnimal,
  'مبلغ العرض لازم يكون أكبر من المدفوع مقدمًا للحيوان ({amount})، أضف باقي بنود المناسبة',
);
