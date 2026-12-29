import { Money } from '@common/money/money';
import { animalRemainingBeforeFees } from './animal-remaining-before-fees';

const rest = (agreed: number, deposit: number, credit: number) =>
  animalRemainingBeforeFees({
    agreedPrice: Money.of(agreed),
    deposit: Money.of(deposit),
    visitFeeCredit: Money.of(credit),
  }).halalas;

describe('animalRemainingBeforeFees', () => {
  it('is agreed − deposit − credit', () => {
    expect(rest(210_000, 50_000, 5_000)).toBe(155_000);
  });
  it('is 0 when deposit + credit cover the price', () => {
    expect(rest(210_000, 210_000, 0)).toBe(0);
  });
  it('keeps one halala', () => {
    expect(rest(210_000, 209_998, 1)).toBe(1);
  });
  it('is never negative', () => {
    expect(rest(100, 100, 1)).toBe(0);
  });
});
