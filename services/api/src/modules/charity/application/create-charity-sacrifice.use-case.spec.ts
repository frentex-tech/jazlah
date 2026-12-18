import { FakePaymentProvider } from '@integrations/payments/testing';
import { Money } from '@common/money/money';
import { charityTestKit } from './charity-test-kit.fake';
import { CreateCharitySacrificeUseCase } from './create-charity-sacrifice.use-case';

describe('CreateCharitySacrificeUseCase', () => {
  it('opens a sacrifice beside an open one and audits it', async () => {
    const { charity, settings, transactions, audit } = charityTestKit(
      new FakePaymentProvider(),
    );
    charity.seedSacrifice();
    const view = await new CreateCharitySacrificeUseCase(
      charity,
      settings,
      transactions,
      audit,
    ).execute('admin-1', {
      animal: 'cow',
      totalShares: 7,
      pricePerShare: Money.of(90_000),
    });
    expect(view.sacrifice).toMatchObject({ animal: 'cow', status: 'open' });
    expect(charity.sacrifices.map((row) => row.status)).toEqual([
      'open',
      'open',
    ]);
    expect(audit.rows).toEqual([
      expect.objectContaining({
        actorId: 'admin-1',
        action: 'charity.sacrifice.created',
        entityId: view.sacrifice.id,
        metadata: {
          animal: 'cow',
          totalShares: 7,
          priceHalalasPerShare: 90_000,
        },
      }),
    ]);
  });
});
