import { Money } from '@common/money/money';
import { buildFinanceUseCases } from './finance-use-cases.fake';

describe('GetVatReportUseCase', () => {
  it('answers every day of the range with zeros where nothing was delivered', async () => {
    const { vatReport, reports } = buildFinanceUseCases();
    reports.days = [
      {
        date: '2026-12-18',
        orders: 2,
        total: Money.of(23000),
        vat: Money.of(3000),
      },
    ];

    const report = await vatReport.execute('2026-12-17', '2026-12-18');

    expect(
      report.rows.map((row) => [row.date, row.orders, row.vat.halalas]),
    ).toEqual([
      ['2026-12-17', 0, 0],
      ['2026-12-18', 2, 3000],
    ]);
    expect(report.orders).toBe(2);
    expect(report.total.halalas).toBe(23000);
    expect(report.vat.halalas).toBe(3000);
  });
});
