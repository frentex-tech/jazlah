import {
  buildFinanceUseCases,
  FINANCE_VENDOR_ID,
  financeVendor,
  orderSale,
} from './finance-use-cases.fake';

const OTHER = '44444444-4444-4444-8444-444444444444';

async function threeSales() {
  const kit = buildFinanceUseCases();
  kit.vendors.vendors.set(OTHER, financeVendor({ id: OTHER }));
  kit.ledger.now = new Date('2026-12-17T21:30:00.000Z'); // 00:30 on the 18th, Riyadh
  kit.orders.sales.set('a', orderSale({ orderId: 'a' }));
  await kit.accrue.execute('a');
  kit.orders.sales.set('b', orderSale({ orderId: 'b', vendorId: OTHER }));
  await kit.accrue.execute('b');
  kit.ledger.now = new Date('2026-12-19T09:00:00.000Z');
  kit.orders.sales.set('c', orderSale({ orderId: 'c', vendorId: OTHER }));
  await kit.accrue.execute('c');
  return kit;
}

describe('GetSalesReportUseCase', () => {
  it('answers every Riyadh day of the range, and the total', async () => {
    const { salesReport } = await threeSales();

    const report = await salesReport.execute('2026-12-17', '2026-12-19', 'day');

    expect(
      report.rows.map((row) => [row.key, row.orders, row.sales.halalas]),
    ).toEqual([
      ['2026-12-17', 0, 0],
      ['2026-12-18', 2, 128000],
      ['2026-12-19', 1, 64000],
    ]);
    expect(report.total.orders).toBe(3);
    expect(report.total.commission.halalas).toBe(23040);
  });

  it('answers each store, most sales first, with its name', async () => {
    const { salesReport } = await threeSales();

    const report = await salesReport.execute(
      '2026-12-17',
      '2026-12-19',
      'vendor',
    );

    expect(report.rows.map((row) => [row.key, row.orders])).toEqual([
      [OTHER, 2],
      [FINANCE_VENDOR_ID, 1],
    ]);
    expect(report.rows[0]?.vendorName?.en).toBe('Butcher');
  });
});
