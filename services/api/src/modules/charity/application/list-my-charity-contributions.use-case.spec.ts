import { FakePaymentProvider } from '@integrations/payments/testing';
import { Money } from '@common/money/money';
import { charityTestKit } from './charity-test-kit.fake';
import { ListMyCharityContributionsUseCase } from './list-my-charity-contributions.use-case';

describe('ListMyCharityContributionsUseCase', () => {
  it('lists only the customer’s contributions, each with its sacrifice', async () => {
    const { charity, settings, clock } = charityTestKit(
      new FakePaymentProvider(),
    );
    const sacrifice = charity.seedSacrifice();
    for (const userId of ['user-1', 'user-2']) {
      await charity.createContribution({
        userId,
        sacrificeId: sacrifice.id,
        shares: 1,
        amount: Money.of(120_000),
        intention: 'self',
        onBehalfOf: null,
        createdAt: clock.now(),
        expiresAt: new Date('2026-12-20T09:15:00Z'),
        idempotencyKey: 'key-1',
      });
    }
    const page = await new ListMyCharityContributionsUseCase(
      charity,
      charity,
      settings,
      clock,
    ).execute('user-1', { limit: 20, cursor: null });
    expect(page.items).toEqual([
      expect.objectContaining({
        contribution: expect.objectContaining({ userId: 'user-1' }) as unknown,
        sacrifice: expect.objectContaining({ takenShares: 2 }) as unknown,
        maxSharesPerContribution: 7,
      }),
    ]);
  });
});
