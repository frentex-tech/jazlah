import { Money } from '@common/money/money';
import { netOfVat } from './net-of-vat';

describe('netOfVat', () => {
  it('takes the VAT out of a gross amount', () => {
    expect(netOfVat(Money.of(11500)).halalas).toBe(10000);
  });

  it('rounds the VAT half up, so the net rounds down', () => {
    // 15 × 15 / 115 = 1.956… → 2 halalas of VAT.
    expect(netOfVat(Money.of(15)).halalas).toBe(13);
    expect(netOfVat(Money.of(1)).halalas).toBe(1);
  });

  it('keeps zero', () => {
    expect(netOfVat(Money.zero()).halalas).toBe(0);
  });
});
