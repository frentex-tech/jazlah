import { Money } from '@common/money/money';
import { animalVisitCredit } from './animal-visit-credit';

const credit = (fee: number, agreed: number, deposit: number) =>
  animalVisitCredit(Money.of(fee), Money.of(agreed), Money.of(deposit)).halalas;

describe('animalVisitCredit', () => {
  it('takes the whole fee when it fits', () => {
    expect(credit(5_000, 210_000, 50_000)).toBe(5_000);
  });
  it('is 0 when the deposit is the agreed price', () => {
    expect(credit(5_000, 210_000, 210_000)).toBe(0);
  });
  it('is capped at agreed − deposit', () => {
    expect(credit(5_000, 210_000, 207_000)).toBe(3_000);
  });
  it('is 0 for no fee', () => {
    expect(credit(0, 210_000, 50_000)).toBe(0);
  });
  it('keeps one halala', () => {
    expect(credit(1, 210_000, 50_000)).toBe(1);
    expect(credit(5_000, 210_000, 209_999)).toBe(1);
  });
  it('is never negative', () => {
    expect(credit(5_000, 100, 200)).toBe(0);
  });
});
