import { netSalesOf } from './net-sales-of';

const totals = (
  orders: number,
  totalHalalas: number,
  refundedHalalas: number,
) => ({
  orders,
  totalHalalas,
  refundedHalalas,
  codOrders: 0,
  codTotalHalalas: 0,
});

describe('netSalesOf', () => {
  it('takes the refunds off and averages per order, rounded down', () => {
    const { net, average } = netSalesOf(totals(3, 25_001, 1));
    expect(net.halalas).toBe(25_000);
    // 25,000 / 3 = 8,333.3.
    expect(average?.halalas).toBe(8_333);
  });

  it('has no average without orders', () => {
    const { net, average } = netSalesOf(totals(0, 0, 0));
    expect(net.halalas).toBe(0);
    expect(average).toBeNull();
  });

  it('never averages below zero when refunds exceed the sales', () => {
    const { net, average } = netSalesOf(totals(1, 1_000, 1_001));
    expect(net.halalas).toBe(-1);
    expect(average?.halalas).toBe(0);
  });
});
