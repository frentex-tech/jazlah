import { FakePaymentProvider } from '@integrations/payments/testing';
import { Money } from '@common/money/money';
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
  const useCase = new CreateCharityContributionUseCase(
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
  const sacrifice = kit.charity.seedSacrifice();
  const command = {
    userId: 'user-1',
    idempotencyKey: 'key-1',
    sacrificeId: sacrifice.id,
    shares: 3,
    intention: 'self' as const,
    onBehalfOf: null,
    paymentMethod: 'mada',
  };
  return { ...kit, useCase, sacrifice, command };
}

describe('CreateCharityContributionUseCase', () => {
  it('holds the shares for 15 minutes under the sacrifice lock and opens the payment page', async () => {
    const { useCase, command, charity, payments, sacrifice } = setUp();
    const view = await useCase.execute(command, 'ar');
    expect(charity.locks).toEqual([sacrifice.id, view.contribution.id]);
    expect(view.contribution).toMatchObject({
      status: 'pending_payment',
      shares: 3,
      expiresAt: new Date('2026-12-20T09:15:00Z'),
    });
    expect(view.contribution.amount.halalas).toBe(360_000);
    expect(view.sacrifice).toMatchObject({ takenShares: 3, paidShares: 0 });
    expect(view.maxSharesPerContribution).toBe(7);
    expect(payments.attempts).toEqual([
      expect.objectContaining({
        orderId: null,
        charityContributionId: view.contribution.id,
        method: 'mada',
      }),
    ]);
    expect(payments.attempts[0]?.webLocale).toBeUndefined();
    expect(view.payment?.nextAction).toMatchObject({
      type: 'redirect',
      returnUrl: `http://localhost/v1/webhooks/payments/fake/return/charity/${view.contribution.id}`,
    });
  });

  it('stores webLocale and builds the localized web return URL for web Arabic and English', async () => {
    const { useCase, command, payments } = setUp();
    const arabicDefault = await useCase.execute(
      { ...command, idempotencyKey: 'web-ar-default', channel: 'web' },
      'ar',
    );
    expect(payments.attempts[0]?.webLocale).toBe('ar');
    expect(arabicDefault.payment?.nextAction).toMatchObject({
      type: 'redirect',
      returnUrl: `http://localhost/v1/webhooks/payments/fake/return/charity/${arabicDefault.contribution.id}/web/ar`,
    });

    const english = await useCase.execute(
      {
        ...command,
        idempotencyKey: 'web-en',
        channel: 'web',
        locale: 'en',
      },
      'en',
    );
    expect(payments.attempts[1]?.webLocale).toBe('en');
    expect(english.payment?.nextAction).toMatchObject({
      type: 'redirect',
      returnUrl: `http://localhost/v1/webhooks/payments/fake/return/charity/${english.contribution.id}/web/en`,
    });
  });

  it('rejects a replay of the same key on another channel with PAYMENT_IN_PROGRESS', async () => {
    const { useCase, command } = setUp();
    await useCase.execute(command, 'ar');
    await expect(
      useCase.execute({ ...command, channel: 'web', locale: 'en' }, 'en'),
    ).rejects.toMatchObject({ code: 'PAYMENT_IN_PROGRESS' });
  });

  it('answers a repeat of the same key with the first contribution', async () => {
    const { useCase, command, charity, payments } = setUp();
    const first = await useCase.execute(command, 'ar');
    const again = await useCase.execute(command, 'ar');
    expect(again.contribution.id).toBe(first.contribution.id);
    expect(charity.contributions).toHaveLength(1);
    expect(payments.attempts).toHaveLength(1);
  });

  it('keeps the name a contribution is on behalf of only for that intention', async () => {
    const { useCase, command } = setUp();
    const view = await useCase.execute(
      { ...command, intention: 'on_behalf', onBehalfOf: 'Late father' },
      'ar',
    );
    expect(view.contribution.onBehalfOf).toBe('Late father');
  });

  it('refuses the cod payment method', async () => {
    const { useCase, command } = setUp();
    await expect(
      useCase.execute({ ...command, paymentMethod: 'cod' }, 'ar'),
    ).rejects.toMatchObject({ code: 'PAYMENT_METHOD_NOT_AVAILABLE' });
  });

  it('refuses the wallet while the wallet flag is off, keeping nothing', async () => {
    const { useCase, command, wallet, charity } = setUp();
    wallet.enabled = false;
    wallet.balance = Money.of(1_000_000);
    await expect(
      useCase.execute({ ...command, paymentMethod: 'wallet' }, 'ar'),
    ).rejects.toMatchObject({ code: 'PAYMENT_METHOD_NOT_AVAILABLE' });
    expect(wallet.taken).toEqual([]);
    expect(charity.contributions).toEqual([]);
  });

  it('pays in full from the wallet at once: no hold, no payment attempt, the bonus earned', async () => {
    const { useCase, command, wallet, payments, bonus } = setUp();
    wallet.balance = Money.of(400_000);
    const view = await useCase.execute(
      { ...command, paymentMethod: 'wallet' },
      'ar',
    );
    expect(view.contribution).toMatchObject({
      status: 'paid',
      expiresAt: null,
    });
    expect(view.payment).toBeNull();
    expect(payments.attempts).toEqual([]);
    expect(wallet.taken).toEqual([
      {
        userId: 'user-1',
        contributionId: view.contribution.id,
        amount: 360_000,
      },
    ]);
    expect(wallet.balance.halalas).toBe(40_000);
    expect(bonus.awarded).toEqual([
      { userId: 'user-1', contributionId: view.contribution.id },
    ]);
    expect(view.sacrifice).toMatchObject({ takenShares: 3, paidShares: 3 });
  });

  it('refuses the wallet below the full amount: no split, no overdraft', async () => {
    const { useCase, command, wallet, payments } = setUp();
    wallet.balance = Money.of(359_999);
    await expect(
      useCase.execute({ ...command, paymentMethod: 'wallet' }, 'ar'),
    ).rejects.toMatchObject({
      code: 'WALLET_INSUFFICIENT',
      details: { balanceHalalas: 359_999 },
    });
    expect(wallet.taken).toEqual([]);
    expect(payments.attempts).toEqual([]);
    // The transaction rolls the held contribution back (charity e2e); the fake does not.
  });

  it('fills the batch from the wallet and opens the next', async () => {
    const { useCase, command, wallet, charity, sacrifice } = setUp();
    wallet.balance = Money.of(1_000_000);
    await useCase.execute(
      { ...command, shares: 7, paymentMethod: 'wallet' },
      'ar',
    );
    const now = new Date('2026-12-20T09:00:00Z');
    expect(await charity.findSacrifice(sacrifice.id, now)).toMatchObject({
      status: 'full',
    });
    expect(await charity.anyOpen()).toBe(true);
  });

  it('takes the wallet once for a repeat of the same key', async () => {
    const { useCase, command, wallet } = setUp();
    wallet.balance = Money.of(1_000_000);
    const body = { ...command, paymentMethod: 'wallet' };
    const first = await useCase.execute(body, 'ar');
    const again = await useCase.execute(body, 'ar');
    expect(again.contribution.id).toBe(first.contribution.id);
    expect(wallet.taken).toHaveLength(1);
  });

  it('refuses a name to give on behalf of with the self intention', async () => {
    const { useCase, command } = setUp();
    await expect(
      useCase.execute({ ...command, onBehalfOf: 'Late father' }, 'ar'),
    ).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ field: 'onBehalfOf', constraints: ['emptyWithSelf'] }],
    });
  });

  it('refuses more shares than one contribution may buy', async () => {
    const { useCase, command, charity } = setUp();
    await expect(
      useCase.execute({ ...command, shares: 8 }, 'ar'),
    ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    expect(charity.contributions).toEqual([]);
  });

  it('answers NOT_FOUND for an unknown sacrifice', async () => {
    const { useCase, command } = setUp();
    await expect(
      useCase.execute({ ...command, sacrificeId: 'missing' }, 'ar'),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('never sells shares another customer paid or holds', async () => {
    const { useCase, command, payments } = setUp();
    await useCase.execute({ ...command, shares: 5 }, 'ar');
    await expect(
      useCase.execute(
        { ...command, userId: 'user-2', idempotencyKey: 'key-2' },
        'ar',
      ),
    ).rejects.toMatchObject({
      code: 'CHARITY_SHARES_UNAVAILABLE',
      details: { remainingShares: 2 },
    });
    expect(payments.attempts).toHaveLength(1);
  });

  it('lets go of the customer’s earlier unpaid holds when they start another: one hold per customer', async () => {
    const { useCase, command, charity, payments } = setUp();
    const first = await useCase.execute({ ...command, shares: 2 }, 'ar');
    const second = await useCase.execute(
      { ...command, shares: 2, idempotencyKey: 'key-2' },
      'ar',
    );
    const third = await useCase.execute(
      { ...command, shares: 3, idempotencyKey: 'key-3' },
      'ar',
    );

    expect(charity.contributions.map((row) => [row.id, row.status])).toEqual([
      [first.contribution.id, 'failed'],
      [second.contribution.id, 'failed'],
      [third.contribution.id, 'pending_payment'],
    ]);
    expect(third.sacrifice).toMatchObject({ takenShares: 3 });
    expect(payments.moves).toEqual([
      { id: first.payment?.attempt.id, to: 'cancelled' },
      { id: second.payment?.attempt.id, to: 'cancelled' },
    ]);
    // Another customer can now buy the 4 shares the first two held.
    await expect(
      useCase.execute(
        { ...command, userId: 'user-2', shares: 4, idempotencyKey: 'key-4' },
        'ar',
      ),
    ).resolves.toMatchObject({ sacrifice: { takenShares: 7 } });
  });

  it('keeps the hold on a repeat of the same key, and another customer’s holds always', async () => {
    const { useCase, command, charity } = setUp();
    await useCase.execute(
      { ...command, userId: 'user-2', shares: 2, idempotencyKey: 'other' },
      'ar',
    );
    await useCase.execute(command, 'ar');
    await useCase.execute(command, 'ar');

    expect(charity.contributions.map((row) => row.status)).toEqual([
      'pending_payment',
      'pending_payment',
    ]);
  });

  it('sells the shares again once a hold has ended', async () => {
    const { useCase, command, clock } = setUp();
    await useCase.execute({ ...command, shares: 7 }, 'ar');
    clock.set(new Date('2026-12-20T09:15:00Z'));
    await expect(
      useCase.execute({ ...command, idempotencyKey: 'key-2' }, 'ar'),
    ).resolves.toMatchObject({ sacrifice: { takenShares: 3 } });
  });

  it('refuses a sacrifice that is no longer open', async () => {
    const { useCase, command, charity } = setUp();
    const full = charity.seedSacrifice({ status: 'full' });
    await expect(
      useCase.execute({ ...command, sacrificeId: full.id }, 'ar'),
    ).rejects.toMatchObject({ code: 'CHARITY_SHARES_UNAVAILABLE' });
  });
});
