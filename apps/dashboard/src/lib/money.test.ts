import assert from 'node:assert/strict';
import { halalasOf, sar, sarInput, weight } from './money.ts';

assert.equal(sar(8900, 'ar'), '89.00 ر.س');
assert.equal(sar(150, 'en'), 'SAR 1.50');
assert.equal(sar(118000, 'ar'), '1,180.00 ر.س');
assert.equal(sar(484835000, 'en'), 'SAR 4,848,350.00');
assert.equal(sar(-150, 'ar'), '-1.50 ر.س');
assert.equal(halalasOf('45'), 4500);
assert.equal(halalasOf(' 45.5 '), 4550);
assert.equal(halalasOf('٤٥٫٠٠'), 4500);
assert.equal(halalasOf('0'), 0);
assert.equal(halalasOf('0.07'), 7);
assert.equal(halalasOf('1.234'), null);
assert.equal(halalasOf('-1'), null);
assert.equal(halalasOf(''), null);
assert.equal(halalasOf('abc'), null);
assert.equal(halalasOf('1,000'), 100000);
assert.equal(halalasOf('12,345.50'), 1234550);
assert.equal(halalasOf('١٬٠٠٠'), 100000);
assert.equal(halalasOf('1,0'), null);
assert.equal(halalasOf('1,00,000'), null);
assert.equal(sarInput(17000), '170.00');
console.log('money: ok');

assert.equal(weight(12500, 'ar'), '12.5 كجم');
assert.equal(weight(1000, 'en'), '1 kg');
assert.equal(weight(750, 'ar'), '750 جم');
assert.equal(weight(13333, 'en'), '13.33 kg');
