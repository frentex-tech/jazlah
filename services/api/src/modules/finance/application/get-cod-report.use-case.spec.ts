import { Money } from '@common/money/money';
import { buildFinanceUseCases } from './finance-use-cases.fake';

describe('GetCodReportUseCase', () => {
  it('answers the cash collected and settled', async () => {
    const { codReport, reports } = buildFinanceUseCases();
    reports.cash = {
      shipments: 3,
      collected: Money.of(30000),
      settled: Money.of(10000),
    };

    expect(await codReport.execute('2026-12-17', '2026-12-18')).toEqual(
      reports.cash,
    );
  });
});
