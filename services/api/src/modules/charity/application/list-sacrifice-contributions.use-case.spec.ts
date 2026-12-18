import { FakePaymentProvider } from '@integrations/payments/testing';
import { Money } from '@common/money/money';
import { charityTestKit } from './charity-test-kit.fake';
import { ListSacrificeContributionsUseCase } from './list-sacrifice-contributions.use-case';

describe('ListSacrificeContributionsUseCase', () => {
  it('lists the contributions of a sacrifice with their customers’ names', async () => {
    const { charity, names, clock } = charityTestKit(new FakePaymentProvider());
    const sacrifice = charity.seedSacrifice();
    await charity.createContribution({
      userId: 'user-1',
      sacrificeId: sacrifice.id,
      shares: 1,
      amount: Money.of(120_000),
      intention: 'self',
      onBehalfOf: null,
      createdAt: clock.now(),
      expiresAt: clock.now(),
      idempotencyKey: 'key-1',
    });
    const view = await new ListSacrificeContributionsUseCase(
      charity,
      charity,
      names,
      clock,
    ).execute(sacrifice.id, { limit: 20, cursor: null });
    expect(view.page.items).toHaveLength(1);
    expect(view.names.get('user-1')).toBe('Sara Ali');
  });

  it('answers NOT_FOUND for an unknown sacrifice', async () => {
    const { charity, names, clock } = charityTestKit(new FakePaymentProvider());
    await expect(
      new ListSacrificeContributionsUseCase(
        charity,
        charity,
        names,
        clock,
      ).execute('missing', { limit: 20, cursor: null }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
