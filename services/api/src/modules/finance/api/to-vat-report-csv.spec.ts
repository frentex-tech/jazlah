import { toVatReportCsv } from './to-vat-report-csv';

describe('toVatReportCsv', () => {
  const report = {
    rows: [
      {
        date: '2026-12-01',
        orders: 2,
        totalHalalas: 23000,
        vatHalalas: 3000,
        refundedHalalas: 0,
        refundedVatHalalas: 0,
        netVatHalalas: 3000,
      },
      {
        date: '2026-12-02',
        orders: 0,
        totalHalalas: 0,
        vatHalalas: 0,
        refundedHalalas: 11500,
        refundedVatHalalas: 1500,
        netVatHalalas: -1500,
      },
    ],
    orders: 2,
    totalHalalas: 23000,
    vatHalalas: 3000,
    refundedHalalas: 11500,
    refundedVatHalalas: 1500,
    netVatHalalas: 1500,
  };

  it('writes a row per day with its refunds and net VAT, then the total row (QA M-8)', () => {
    expect(toVatReportCsv(report)).toBe(
      '\uFEFFاليوم,الطلبات,الإجمالي شامل الضريبة (ر.س),ضريبة القيمة المضافة (ر.س),المسترد شامل الضريبة (ر.س),ضريبة المسترد (ر.س),صافي الضريبة (ر.س)\r\n' +
        '2026-12-01,2,230.00,30.00,0.00,0.00,30.00\r\n' +
        '2026-12-02,0,0.00,0.00,115.00,15.00,-15.00\r\n' +
        'الإجمالي,2,230.00,30.00,115.00,15.00,15.00\r\n',
    );
  });

  it('writes English headers and the total label with `en`', () => {
    const [header, , , total] = toVatReportCsv(report, 'en').split('\r\n');

    expect(header).toBe(
      '\uFEFFDay,Orders,Total incl. VAT (SAR),VAT (SAR),Refunded incl. VAT (SAR),Refunds VAT (SAR),Net VAT (SAR)',
    );
    expect(total).toBe('Total,2,230.00,30.00,115.00,15.00,15.00');
  });
});
