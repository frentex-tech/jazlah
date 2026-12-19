import {
  buildFinanceUseCases,
  FINANCE_VENDOR_ID,
  financeVendor,
  orderSale,
} from './finance-use-cases.fake';

const OTHER = '44444444-4444-4444-8444-444444444444';

describe('GetFinanceSummaryUseCase', () => {
  it('sums the range against the days before, and splits what is owed by status', async () => {
    const { summary, accrue, orders, vendors, ledger } = buildFinanceUseCases();
    vendors.vendors.set(OTHER, financeVendor({ id: OTHER, suspended: true }));
    // 2026-12-12 (the week before) and 2026-12-19, Riyadh.
    ledger.now = new Date('2026-12-12T09:00:00.000Z');
    orders.sales.set('old', orderSale({ orderId: 'old' }));
    await accrue.execute('old');
    ledger.now = new Date('2026-12-19T09:00:00.000Z');
    orders.sales.set('new', orderSale({ orderId: 'new' }));
    orders.sales.set('held', orderSale({ orderId: 'held', vendorId: OTHER }));
    await accrue.execute('new');
    await accrue.execute('held');

    const result = await summary.execute('2026-12-13', '2026-12-19');

    expect(result.sales.halalas).toBe(128000);
    expect(result.commission.halalas).toBe(15360);
    expect(result.previousSales.halalas).toBe(64000);
    expect(result.previousCommission.halalas).toBe(7680);
    expect(result.vendorDues.halalas).toBe(112640);
    expect(result.onHold.halalas).toBe(56320);
    expect(FINANCE_VENDOR_ID).not.toBe(OTHER);
  });

  it('is all zero without entries', async () => {
    const { summary } = buildFinanceUseCases();

    const result = await summary.execute('2026-12-13', '2026-12-19');

    expect(result.sales.halalas).toBe(0);
    expect(result.vendorDues.halalas).toBe(0);
  });
});
