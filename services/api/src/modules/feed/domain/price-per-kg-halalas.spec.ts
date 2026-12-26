import { pricePerKgHalalas } from './price-per-kg-halalas';

describe('pricePerKgHalalas', () => {
  it.each([
    ['a 20 kg bale at 38 SAR', 3800, 'bale', 20, 190],
    ['a ton at 1850 SAR', 185_000, 'ton', null, 185],
    ['a kg', 250, 'kg', null, 250],
    ['a 20 kg bag, half a halala up', 1_010, 'bag', 20, 51],
    ['a 20 kg bag, under half down', 1_009, 'bag', 20, 50],
    ['a ton, half up', 1_500, 'ton', null, 2],
    ['a ton, under half down', 1_499, 'ton', null, 1],
    ['one halala a ton', 1, 'ton', null, 0],
    ['a bale with no weight', 3800, 'bale', null, null],
    ['a bag with no weight', 3800, 'bag', null, null],
  ] as const)('%s', (_label, price, unit, weight, expected) => {
    expect(pricePerKgHalalas(price, unit, weight)).toBe(expected);
  });

  it('ignores a stray weight on ton and kg', () => {
    expect(pricePerKgHalalas(185_000, 'ton', 20)).toBe(185);
  });
});
