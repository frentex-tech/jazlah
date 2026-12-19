import { FakePaymentProvider } from '@integrations/payments/testing';
import { ApplyCharityPaymentStatusUseCase } from './apply-charity-payment-status.use-case';
import { charityTestKit } from './charity-test-kit.fake';
import { CreateCharityContributionUseCase } from './create-charity-contribution.use-case';
import { GetMyCharityContributionUseCase } from './get-my-charity-contribution.use-case';

function setUp() {
  const kit = charityTestKit(new FakePaymentProvider());
  const create = new CreateCharityContributionUseCase(
    kit.charity,
    kit.charity,
    kit.settings,
    kit.payments,
    kit.providers,
    kit.sessions,
    kit.transactions,
    kit.idempotency,
    kit.clock,
    kit.wallet,
    kit.bonus,
  );
  const apply = new ApplyCharityPaymentStatusUseCase(
    kit.charity,
    kit.charity,
    kit.settings,
    kit.payments,
    kit.providers,
    kit.transactions,
    kit.idempotency,
    kit.audit,
    kit.bonus,
    kit.clock,
  );
  const get = new GetMyCharityContributionUseCase(
    kit.charity,
    kit.charity,
    kit.settings,
    kit.payments,
    kit.providers,
    apply,
    kit.clock,
  );
  const sacrifice = kit.charity.seedSacrifice();
  const buy = () =>
    create.execute(
      {
        userId: 'user-1',
        idempotencyKey: 'key-1',
        sacrificeId: sacrifice.id,
        shares: 1,
        intention: 'self',
        onBehalfOf: null,
        paymentMethod: 'mada',
      },
      'ar',
    );
  return { ...kit, get, buy };
}

describe('GetMyCharityContributionUseCase', () => {
  it('answers NOT_FOUND for another customer’s contribution or an unknown id', async () => {
    const { get, buy } = setUp();
    const { contribution } = await buy();
    await expect(get.execute('user-2', contribution.id)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(get.execute('user-1', 'missing')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('applies a capture the webhook has not delivered, asking at most every 10 seconds', async () => {
    const { get, buy, provider, payments, clock } = setUp();
    const { contribution } = await buy();
    const [attempt] = payments.attempts;
    await expect(get.execute('user-1', contribution.id)).resolves.toMatchObject(
      {
        contribution: { status: 'pending_payment' },
      },
    );
    provider.resolve(attempt.id, 'captured');
    await expect(get.execute('user-1', contribution.id)).resolves.toMatchObject(
      {
        contribution: { status: 'pending_payment' },
      },
    );
    clock.set(new Date('2026-12-20T09:00:10Z'));
    await expect(get.execute('user-1', contribution.id)).resolves.toMatchObject(
      {
        contribution: { status: 'paid' },
        sacrifice: { paidShares: 1 },
      },
    );
  });

  it('keeps the contribution as it is while the provider is unavailable', async () => {
    const { get, buy, provider } = setUp();
    const { contribution } = await buy();
    provider.failStatus = true;
    await expect(get.execute('user-1', contribution.id)).resolves.toMatchObject(
      {
        contribution: { status: 'pending_payment' },
      },
    );
  });
});
