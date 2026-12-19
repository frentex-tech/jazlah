import { FakePaymentProvider } from '@integrations/payments/testing';
import { charityTestKit } from './charity-test-kit.fake';
import { CreateCharityContributionUseCase } from './create-charity-contribution.use-case';
import { ExpireCharityHoldsUseCase } from './expire-charity-holds.use-case';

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
  const expire = new ExpireCharityHoldsUseCase(
    kit.charity,
    kit.charity,
    kit.payments,
    kit.transactions,
    kit.clock,
  );
  const sacrifice = kit.charity.seedSacrifice();
  const buy = (key: string) =>
    create.execute(
      {
        userId: 'user-1',
        idempotencyKey: key,
        sacrificeId: sacrifice.id,
        shares: 2,
        intention: 'self',
        onBehalfOf: null,
        paymentMethod: 'mada',
      },
      'ar',
    );
  return { ...kit, expire, buy };
}

describe('ExpireCharityHoldsUseCase', () => {
  it('fails ended holds and cancels their unfinished payments, once', async () => {
    const { expire, buy, clock, charity, payments } = setUp();
    const { contribution } = await buy('key-1');
    clock.set(new Date('2026-12-20T09:15:00Z'));
    await expect(expire.execute()).resolves.toBe(1);
    await expect(expire.execute()).resolves.toBe(0);
    expect(await charity.findContribution(contribution.id)).toMatchObject({
      status: 'failed',
      expiresAt: null,
    });
    expect(payments.moves.map((move) => move.to)).toEqual(['cancelled']);
  });

  it('leaves a hold that is still alive', async () => {
    const { expire, buy, clock, charity } = setUp();
    const { contribution } = await buy('key-1');
    clock.set(new Date('2026-12-20T09:14:59Z'));
    await expect(expire.execute()).resolves.toBe(0);
    expect(await charity.findContribution(contribution.id)).toMatchObject({
      status: 'pending_payment',
    });
  });
});
