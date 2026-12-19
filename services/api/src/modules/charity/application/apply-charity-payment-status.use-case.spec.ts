import { FakePaymentProvider } from '@integrations/payments/testing';
import { Money } from '@common/money/money';
import { ApplyCharityPaymentStatusUseCase } from './apply-charity-payment-status.use-case';
import { charityTestKit } from './charity-test-kit.fake';
import { CreateCharityContributionUseCase } from './create-charity-contribution.use-case';

/** Replays the first result of a key, as `IdempotencyRunner` does. */
function replaying() {
  const outcomes = new Map<string, unknown>();
  return {
    runOnce: async <T>(op: string, key: string, work: () => Promise<T>) => {
      const id = `${op}:${key}`;
      if (outcomes.has(id)) return outcomes.get(id) as T;
      const result = await work();
      outcomes.set(id, result);
      return result;
    },
  };
}

function setUp() {
  const kit = charityTestKit(new FakePaymentProvider(), replaying());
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
  const sacrifice = kit.charity.seedSacrifice();
  const buy = async (shares: number, key: string) => {
    const view = await create.execute(
      {
        userId: 'user-1',
        idempotencyKey: key,
        sacrificeId: sacrifice.id,
        shares,
        intention: 'self',
        onBehalfOf: null,
        paymentMethod: 'card',
      },
      'ar',
    );
    const attempt = await kit.payments.latestOfCharityContribution(
      view.contribution.id,
    );
    if (attempt === null) throw new Error('no payment attempt');
    return { contribution: view.contribution, attempt };
  };
  const statusOf = async (
    paymentId: string,
    decision: 'captured' | 'failed',
  ) => {
    kit.provider.resolve(paymentId, decision);
    const status = await kit.provider.getStatus({
      merchantReferenceId: paymentId,
    });
    if (status === null) throw new Error('no provider session');
    return status;
  };
  const event = (paymentId: string, eventId: string) => ({
    provider: 'fake' as const,
    eventId,
    paymentId,
    payloadHash: 'hash',
    receivedAt: kit.clock.now(),
  });
  return { ...kit, apply, sacrifice, buy, statusOf, event };
}

describe('ApplyCharityPaymentStatusUseCase', () => {
  it('marks a held contribution paid on capture, once per event', async () => {
    const { apply, buy, statusOf, event, charity, payments, bonus } = setUp();
    const { contribution, attempt } = await buy(2, 'key-1');
    const status = await statusOf(attempt.id, 'captured');
    await apply.execute(attempt, status, event(attempt.id, 'event-1'));
    await apply.execute(attempt, status, event(attempt.id, 'event-1'));
    expect(await charity.findContribution(contribution.id)).toMatchObject({
      status: 'paid',
      paidAt: new Date('2026-12-20T09:00:00Z'),
      expiresAt: null,
    });
    expect(payments.moves).toEqual([{ id: attempt.id, to: 'captured' }]);
    expect(payments.events).toHaveLength(1);
    expect(bonus.awarded).toEqual([
      { userId: 'user-1', contributionId: contribution.id },
    ]);
  });

  it('fills the sacrifice with its last share and opens the next from the settings', async () => {
    const { apply, buy, statusOf, charity, sacrifice } = setUp();
    const { attempt } = await buy(7, 'key-1');
    await apply.execute(attempt, await statusOf(attempt.id, 'captured'));
    expect(charity.sacrifices).toEqual([
      expect.objectContaining({ id: sacrifice.id, status: 'full' }),
      expect.objectContaining({
        status: 'open',
        animal: 'camel',
        totalShares: 7,
        pricePerShare: Money.of(120_000),
      }),
    ]);
  });

  it('opens nothing next when the settings say not to', async () => {
    const { apply, buy, statusOf, charity, settings } = setUp();
    settings.settings = { ...settings.settings, autoOpenNext: false };
    const { attempt } = await buy(7, 'key-1');
    await apply.execute(attempt, await statusOf(attempt.id, 'captured'));
    expect(charity.sacrifices.map((row) => row.status)).toEqual(['full']);
  });

  it('takes the shares again for a late capture while they are still free', async () => {
    const { apply, buy, statusOf, charity, clock } = setUp();
    const { contribution, attempt } = await buy(2, 'key-1');
    clock.set(new Date('2026-12-20T09:20:00Z'));
    await apply.execute(attempt, await statusOf(attempt.id, 'captured'));
    expect(await charity.findContribution(contribution.id)).toMatchObject({
      status: 'paid',
    });
  });

  it('refunds a late capture whose shares were sold meanwhile', async () => {
    const {
      apply,
      buy,
      statusOf,
      charity,
      clock,
      payments,
      provider,
      audit,
      bonus,
    } = setUp();
    const { contribution, attempt } = await buy(5, 'key-1');
    clock.set(new Date('2026-12-20T09:20:00Z'));
    await buy(5, 'key-2');
    await apply.execute(attempt, await statusOf(attempt.id, 'captured'));
    expect(await charity.findContribution(contribution.id)).toMatchObject({
      status: 'failed',
    });
    expect(payments.moves).toEqual([
      { id: attempt.id, to: 'captured' },
      { id: attempt.id, to: 'refunded' },
    ]);
    expect(
      provider.calls.filter((call) => call.operation === 'refund'),
    ).toHaveLength(1);
    expect(bonus.awarded).toEqual([]);
    expect(audit.rows).toEqual([
      expect.objectContaining({
        action: 'payments.payment.late_captured',
        entityId: attempt.id,
      }),
    ]);
  });

  it('fails the contribution and gives its shares back when the payment fails', async () => {
    const { apply, buy, statusOf, charity, payments, sacrifice, clock } =
      setUp();
    const { contribution, attempt } = await buy(3, 'key-1');
    await apply.execute(attempt, await statusOf(attempt.id, 'failed'));
    expect(await charity.findContribution(contribution.id)).toMatchObject({
      status: 'failed',
    });
    expect(payments.moves).toEqual([{ id: attempt.id, to: 'failed' }]);
    expect(
      await charity.findSacrifice(sacrifice.id, clock.now()),
    ).toMatchObject({
      takenShares: 0,
    });
  });

  it('refuses a status whose amount differs from the payment', async () => {
    const { apply, buy, statusOf, payments } = setUp();
    const { attempt } = await buy(1, 'key-1');
    const status = await statusOf(attempt.id, 'captured');
    await expect(
      apply.execute(attempt, { ...status, amount: Money.of(1) }),
    ).rejects.toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
    expect(payments.moves).toEqual([]);
  });

  it('answers NOT_FOUND for a payment of no contribution', async () => {
    const { apply, buy, statusOf } = setUp();
    const { attempt } = await buy(1, 'key-1');
    const status = await statusOf(attempt.id, 'captured');
    await expect(
      apply.execute({ ...attempt, charityContributionId: null }, status),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
