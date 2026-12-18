import { FakePaymentProvider } from '@integrations/payments/testing';
import { charityTestKit } from './charity-test-kit.fake';
import { ListCharitySacrificesUseCase } from './list-charity-sacrifices.use-case';

describe('ListCharitySacrificesUseCase', () => {
  it('lists sacrifices of a status with the shares taken now and the cap', async () => {
    const { charity, settings, clock } = charityTestKit(
      new FakePaymentProvider(),
    );
    const open = charity.seedSacrifice();
    charity.seedSacrifice({ status: 'executed' });
    settings.settings = { ...settings.settings, maxSharesPerContribution: 3 };
    const view = await new ListCharitySacrificesUseCase(
      charity,
      settings,
      clock,
    ).execute('open', { limit: 20, cursor: null });
    expect(view.page.items).toEqual([
      expect.objectContaining({ id: open.id, takenShares: 0 }),
    ]);
    expect(view.maxSharesPerContribution).toBe(3);
  });
});
