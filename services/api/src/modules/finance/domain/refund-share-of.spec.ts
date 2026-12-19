import { Money } from '@common/money/money';
import { refundShareOf } from './refund-share-of';

const sale = { sales: Money.of(64000), commission: Money.of(-7680) };

describe('refundShareOf', () => {
  it('takes back the refund without VAT and its commission', () => {
    const share = refundShareOf(Money.of(11500), sale, 1200);
    expect(share.sales.halalas).toBe(-10000);
    expect(share.commission.halalas).toBe(1200);
  });

  it('takes back the whole sale on a full refund, exactly', () => {
    const share = refundShareOf(Money.of(73600), sale, 1200);
    expect(share.sales.halalas).toBe(-64000);
    expect(share.commission.halalas).toBe(7680);
  });

  it('takes at most what is left, even for a refund of the delivery fee too', () => {
    const left = { sales: Money.of(1000), commission: Money.of(-119) };
    const share = refundShareOf(Money.of(73600), left, 1200);
    expect(share.sales.halalas).toBe(-1000);
    // 1000 × 12% = 120, but only 119 is still taken.
    expect(share.commission.halalas).toBe(119);
  });

  it('takes nothing once the sale is refunded', () => {
    const left = { sales: Money.zero(), commission: Money.zero() };
    const share = refundShareOf(Money.of(500), left, 1200);
    expect(share.sales.halalas).toBe(0);
    expect(share.commission.halalas).toBe(0);
  });

  it('adds up across partial refunds to the sale', () => {
    let left = sale;
    for (const gross of [11500, 11500, 50600]) {
      const share = refundShareOf(Money.of(gross), left, 1200);
      left = {
        sales: left.sales.add(share.sales),
        commission: left.commission.add(share.commission),
      };
    }
    expect(left.sales.halalas).toBe(0);
    expect(left.commission.halalas).toBe(0);
  });

  it('takes a refund of the delivery fee alone off the items: a refund carries no split', () => {
    // 30.00 SAR delivery fee refunded on its own, the items untouched.
    const share = refundShareOf(Money.of(3000), sale, 1200);
    expect(share.sales.halalas).toBe(-2609);
    expect(share.commission.halalas).toBe(313);
  });
});
