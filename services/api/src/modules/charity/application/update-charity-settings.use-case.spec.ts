import { FakePaymentProvider } from '@integrations/payments/testing';
import { DEFAULT_CHARITY_SETTINGS } from '../domain/default-charity-settings.constants';
import { charityTestKit } from './charity-test-kit.fake';
import { UpdateCharitySettingsUseCase } from './update-charity-settings.use-case';

describe('UpdateCharitySettingsUseCase', () => {
  it('saves the rules and audits the old and new values against the row', async () => {
    const { settings, transactions, audit } = charityTestKit(
      new FakePaymentProvider(),
    );
    const next = {
      ...DEFAULT_CHARITY_SETTINGS,
      nextAnimal: 'sheep',
      nextTotalShares: 1,
    } as const;
    await expect(
      new UpdateCharitySettingsUseCase(settings, transactions, audit).execute(
        'admin-1',
        next,
      ),
    ).resolves.toEqual(next);
    expect(settings.settings).toEqual(next);
    expect(audit.rows).toEqual([
      expect.objectContaining({
        action: 'charity.settings.updated',
        entity: 'charity_settings',
        entityId: settings.id,
        metadata: expect.objectContaining({
          'before.nextAnimal': 'camel',
          'after.nextAnimal': 'sheep',
          'after.nextTotalShares': 1,
        }) as unknown,
      }),
    ]);
  });
});
