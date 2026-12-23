import { findPickupCookLine } from './find-pickup-cook-line';
import { formatOccasionNumber } from './format-occasion-number';
import { parseOccasionNumber } from './parse-occasion-number';

describe('occasion numbers', () => {
  it('formats OC-<number>', () => {
    expect(formatOccasionNumber(1042)).toBe('OC-1042');
  });

  it.each([
    ['OC-1042', 1042],
    [' oc1042 ', 1042],
    ['1042', 1042],
    ['خالد', null],
    ['OC-', null],
    ['JZ-270104-0007', null],
  ])('reads %p as %p', (text, number) => {
    expect(parseOccasionNumber(text)).toBe(number);
  });
});

describe('findPickupCookLine', () => {
  const lines = [{ cookDishId: null }, { cookDishId: 'dish' }];

  it('finds the first cooked line of a pickup request', () => {
    expect(findPickupCookLine(lines, 'pickup')).toBe(1);
    expect(findPickupCookLine([{ cookDishId: null }], 'pickup')).toBeNull();
  });

  it('allows a dish for delivery', () => {
    expect(findPickupCookLine(lines, 'delivery')).toBeNull();
  });
});
