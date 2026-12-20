import { toVatReportCsv } from './to-vat-report-csv';

describe('toVatReportCsv', () => {
  it('writes a row per day, then the total row', () => {
    expect(
      toVatReportCsv({
        rows: [
          {
            date: '2026-12-01',
            orders: 2,
            totalHalalas: 23000,
            vatHalalas: 3000,
          },
          { date: '2026-12-02', orders: 0, totalHalalas: 0, vatHalalas: 0 },
        ],
        orders: 2,
        totalHalalas: 23000,
        vatHalalas: 3000,
      }),
    ).toBe(
      '\uFEFFdate,orders,totalHalalas,vatHalalas\r\n' +
        '2026-12-01,2,23000,3000\r\n2026-12-02,0,0,0\r\ntotal,2,23000,3000\r\n',
    );
  });
});
