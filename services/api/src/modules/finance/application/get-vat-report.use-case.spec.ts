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

  it('takes the refunds made each day off the output VAT, to the halala (QA M-8)', async () => {
    const { vatReport, reports } = buildFinanceUseCases();
    reports.days = [
      {
        date: '2026-12-17',
        orders: 1,
        total: Money.of(57_500),
        vat: Money.of(7_500),
      },
    ];
    reports.refundDays = [
      { date: '2026-12-18', refunded: Money.of(11_500), vat: Money.of(1_500) },
    ];

    const report = await vatReport.execute('2026-12-17', '2026-12-18');

    expect(
      report.rows.map((row) => [
        row.date,
        row.vat.halalas,
        row.refunded.halalas,
        row.refundedVat.halalas,
        row.netVat.halalas,
      ]),
    ).toEqual([
      ['2026-12-17', 7_500, 0, 0, 7_500],
      ['2026-12-18', 0, 11_500, 1_500, -1_500],
    ]);
    expect(report.refunded.halalas).toBe(11_500);
    expect(report.refundedVat.halalas).toBe(1_500);
    expect(report.netVat.halalas).toBe(6_000);
  });

  it('counts a day of visit earnings only in its total and VAT, with no orders (#1055)', async () => {
    const { vatReport, reports } = buildFinanceUseCases();
    reports.visitDays = [
      {
        date: '2026-12-17',
        earnings: 2,
        total: Money.of(10_001),
        vat: Money.of(1_305),
      },
    ];

    const report = await vatReport.execute('2026-12-17', '2026-12-17');

    expect(
      report.rows.map((row) => [
        row.date,
        row.orders,
        row.visitEarnings,
        row.visitTotal.halalas,
        row.visitVat.halalas,
        row.total.halalas,
        row.vat.halalas,
        row.netVat.halalas,
      ]),
    ).toEqual([['2026-12-17', 0, 2, 10_001, 1_305, 10_001, 1_305, 1_305]]);
  });

  it('adds a day’s visit earnings to its orders to the halala, sums the range and still takes refunds off (#1055)', async () => {
    const { vatReport, reports } = buildFinanceUseCases();
    reports.days = [
      {
        date: '2026-12-17',
        orders: 3,
        total: Money.of(34_501),
        vat: Money.of(4_500),
      },
    ];
    reports.visitDays = [
      {
        date: '2026-12-17',
        earnings: 1,
        total: Money.of(5_000),
        vat: Money.of(652),
      },
      {
        date: '2026-12-18',
        earnings: 2,
        total: Money.of(5),
        vat: Money.of(1),
      },
    ];
    reports.refundDays = [
      { date: '2026-12-18', refunded: Money.of(11_500), vat: Money.of(1_500) },
    ];

    const report = await vatReport.execute('2026-12-17', '2026-12-18');

    expect(
      report.rows.map((row) => [
        row.date,
        row.orders,
        row.visitEarnings,
        row.visitTotal.halalas,
        row.visitVat.halalas,
        row.total.halalas,
        row.vat.halalas,
        row.refundedVat.halalas,
        row.netVat.halalas,
      ]),
    ).toEqual([
      ['2026-12-17', 3, 1, 5_000, 652, 39_501, 5_152, 0, 5_152],
      ['2026-12-18', 0, 2, 5, 1, 5, 1, 1_500, -1_499],
    ]);
    expect(report.orders).toBe(3);
    expect(report.visitEarnings).toBe(3);
    expect(report.visitTotal.halalas).toBe(5_005);
    expect(report.visitVat.halalas).toBe(653);
    expect(report.total.halalas).toBe(39_506);
    expect(report.vat.halalas).toBe(5_153);
    expect(report.refunded.halalas).toBe(11_500);
    expect(report.refundedVat.halalas).toBe(1_500);
    expect(report.netVat.halalas).toBe(3_653);
  });
});
