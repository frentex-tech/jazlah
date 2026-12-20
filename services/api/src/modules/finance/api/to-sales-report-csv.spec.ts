import { toSalesReportCsv } from './to-sales-report-csv';

describe('toSalesReportCsv', () => {
  it('writes a row per store, then the total row', () => {
    expect(
      toSalesReportCsv({
        rows: [
          {
            key: '6b7c8d9e-0000-4000-8000-00000000000a',
            vendorName: { ar: 'ملحمة الريان', en: 'Al Rayan' },
            orders: 3,
            salesHalalas: 90000,
            commissionHalalas: 10800,
          },
        ],
        total: {
          key: 'total',
          vendorName: null,
          orders: 3,
          salesHalalas: 90000,
          commissionHalalas: 10800,
        },
      }),
    ).toBe(
      '\uFEFFاليوم أو المتجر,البائع,الطلبات,المبيعات (ر.س),العمولة (ر.س)\r\n' +
        '6b7c8d9e-0000-4000-8000-00000000000a,ملحمة الريان,3,900.00,108.00\r\n' +
        'الإجمالي,,3,900.00,108.00\r\n',
    );
  });
});
