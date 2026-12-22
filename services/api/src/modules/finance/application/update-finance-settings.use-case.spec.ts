import { buildFinanceUseCases } from './finance-use-cases.fake';

const ADMIN_ID = '66666666-6666-4666-8666-666666666666';

describe('UpdateFinanceSettingsUseCase', () => {
  it('saves the settings and audits the old and new values', async () => {
    const { updateSettings, getSettings, audit, settings } =
      buildFinanceUseCases();

    await updateSettings.execute(ADMIN_ID, {
      defaultCommissionBasisPoints: 1000,
      payoutDay: 'thursday',
      minPayoutHalalas: 10_000,
    });

    expect(await getSettings.execute()).toEqual({
      defaultCommissionBasisPoints: 1000,
      payoutDay: 'thursday',
      minPayoutHalalas: 10_000,
    });
    expect(audit.rows).toEqual([
      {
        actorId: ADMIN_ID,
        action: 'finance.settings.updated',
        entity: 'finance_settings',
        entityId: settings.id,
        metadata: {
          'before.defaultCommissionBasisPoints': 1200,
          'before.payoutDay': 'sunday',
          'after.defaultCommissionBasisPoints': 1000,
          'after.payoutDay': 'thursday',
        },
      },
    ]);
  });
});
