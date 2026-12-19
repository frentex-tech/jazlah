import { Money } from '@common/money/money';
import { saleOf } from './sale-of';

describe('saleOf', () => {
  it('records the items without VAT and takes the commission at the rate', () => {
    const sale = saleOf(Money.of(73600), 1200);
    expect(sale.sales.halalas).toBe(64000);
    expect(sale.commission.halalas).toBe(-7680);
  });

  it('rounds the commission half up', () => {
    // 1 halala net (1 gross) × 5000 / 10000 = 0.5 → 1.
    expect(saleOf(Money.of(1), 5000).commission.halalas).toBe(-1);
  });

  it('takes no commission at a zero rate', () => {
    expect(saleOf(Money.of(11500), 0).commission.halalas).toBe(0);
  });

  it('counts a negative base as zero', () => {
    const sale = saleOf(Money.of(-100), 1200);
    expect(sale.sales.halalas).toBe(0);
    expect(sale.commission.halalas).toBe(0);
  });
});
