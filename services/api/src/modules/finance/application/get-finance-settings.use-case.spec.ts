import { buildFinanceUseCases } from './finance-use-cases.fake';

describe('GetFinanceSettingsUseCase', () => {
  it('answers the defaults until saved: 12%, Sunday', async () => {
    const { getSettings } = buildFinanceUseCases();

    expect(await getSettings.execute()).toEqual({
      defaultCommissionBasisPoints: 1200,
      payoutDay: 'sunday',
      minPayoutHalalas: 10_000,
    });
  });
});
