import { formatAnimalNumber } from './format-animal-number';

describe('formatAnimalNumber', () => {
  it('pads to six digits and keeps longer numbers whole', () => {
    expect(formatAnimalNumber(123)).toBe('AN-000123');
    expect(formatAnimalNumber(1_234_567)).toBe('AN-1234567');
  });
});
