import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { FakePaymentProvider } from '@integrations/payments/testing';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import type { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { animalDepositTestKit } from './animal-deposit-test-kit.fake';
import type { PayAnimalDepositCommand } from './pay-animal-deposit-command.type';
import { PayAnimalDepositUseCase } from './pay-animal-deposit.use-case';

/** Replays the first result of a key, as `IdempotencyRunner` does. */
function replaying(): Pick<IdempotencyRunner, 'runOnce' | 'stored'> {
  const outcomes = new Map<string, { fingerprint?: string; value: unknown }>();
  const read = (id: string, fingerprint?: string) => {
    const entry = outcomes.get(id);
    if (entry === undefined) return null;
    if (entry.fingerprint !== fingerprint)
      throw new AppError(ErrorCode.IDEMPOTENCY_KEY_REUSED);
    return entry;
  };
  return {
    runOnce: async <T>(
      op: string,
      key: string,
      work: () => Promise<T>,
      fingerprint?: string,
    ) => {
      const id = `${op}:${key}`;
      const existing = read(id, fingerprint);
      if (existing !== null) return existing.value as T;
      const value = await work();
      outcomes.set(id, { fingerprint, value });
      return value;
    },
    stored: <T>(op: string, key: string, fingerprint?: string) => {
      const entry = outcomes.get(`${op}:${key}`);
      if (entry === undefined) return Promise.resolve(null);
      if (entry.fingerprint !== fingerprint)
        return Promise.reject(new AppError(ErrorCode.IDEMPOTENCY_KEY_REUSED));
      return Promise.resolve(entry.value as T);
    },
  };
}

const command = (
  animalId: string,
  extra: Partial<PayAnimalDepositCommand> = {},
): PayAnimalDepositCommand => ({
  userId: 'user-1',
  animalId,
  idempotencyKey: 'key-1',
  method: 'mada',
  channel: 'app',
  locale: 'ar',
  ...extra,
});

async function codeOf(run: Promise<unknown>): Promise<string> {
  try {
    await run;
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    return (error as AppError).code;
  }
  throw new Error('expected a refusal');
}

describe('PayAnimalDepositUseCase', () => {
  it('opens a card/mada payment of the deposit for the animal, which stays reserved', async () => {
    const kit = animalDepositTestKit(new FakePaymentProvider(), replaying());
    const animal = await kit.seed();
    const result = await kit.pay.execute(command(animal.id));
    expect(result.animalId).toBe(animal.id);
    expect(result.payment?.attempt).toMatchObject({
      reservedAnimalId: animal.id,
      orderId: null,
      method: 'mada',
      status: 'initiated',
    });
    expect(result.payment?.attempt.amount.halalas).toBe(50_000);
    expect(result.payment?.nextAction).toMatchObject({
      type: 'redirect',
      returnUrl: `http://localhost/v1/webhooks/payments/fake/return/animal/${animal.id}`,
    });
    expect((await kit.animals.findById(animal.id))?.status).toBe('reserved');
  });

  it('answers the same attempt for the same key', async () => {
    const kit = animalDepositTestKit(new FakePaymentProvider(), replaying());
    const animal = await kit.seed();
    const first = await kit.pay.execute(command(animal.id));
    const again = await kit.pay.execute(command(animal.id));
    expect(again.payment?.attempt.id).toBe(first.payment?.attempt.id);
    expect(kit.payments.attempts).toHaveLength(1);
  });

  it('cancels a pending attempt and opens a new one for a new key (C9)', async () => {
    const kit = animalDepositTestKit(new FakePaymentProvider(), replaying());
    const animal = await kit.seed();
    const first = await kit.pay.execute(command(animal.id));
    const second = await kit.pay.execute(
      command(animal.id, { idempotencyKey: 'key-2', method: 'card' }),
    );
    expect(second.payment?.attempt.id).not.toBe(first.payment?.attempt.id);
    expect(kit.payments.moves).toEqual([
      { id: first.payment?.attempt.id, to: 'cancelled' },
    ]);
  });

  it('applies a capture the provider already has before a new key, then refuses it', async () => {
    const provider = new FakePaymentProvider();
    const kit = animalDepositTestKit(provider, replaying());
    const animal = await kit.seed();
    const first = await kit.pay.execute(command(animal.id));
    provider.resolve(first.payment?.attempt.id ?? '', 'captured');
    expect(
      await codeOf(
        kit.pay.execute(command(animal.id, { idempotencyKey: 'key-2' })),
      ),
    ).toBe(ErrorCode.ANIMAL_STATUS_CONFLICT);
    expect(await kit.animals.findById(animal.id)).toMatchObject({
      status: 'deposit_paid',
      depositPaidWith: 'mada',
    });
    expect(kit.payments.attempts).toHaveLength(1);
  });

  it('pays the whole deposit from the wallet at once, with no payment', async () => {
    const kit = animalDepositTestKit(new FakePaymentProvider(), replaying());
    kit.wallet.balance = Money.of(50_000);
    const animal = await kit.seed();
    const result = await kit.pay.execute(
      command(animal.id, { method: 'wallet' }),
    );
    expect(result.payment).toBeNull();
    expect(await kit.animals.findById(animal.id)).toMatchObject({
      status: 'deposit_paid',
      depositPaidWith: 'wallet',
    });
    expect(kit.wallet.balance.halalas).toBe(0);
    expect(kit.notices.sent).toEqual([
      { kind: 'animal_deposit_paid', animalId: animal.id },
    ]);
  });

  it('refuses the wallet below the deposit and keeps the animal reserved', async () => {
    const kit = animalDepositTestKit(new FakePaymentProvider(), replaying());
    kit.wallet.balance = Money.of(49_999);
    const animal = await kit.seed();
    expect(
      await codeOf(kit.pay.execute(command(animal.id, { method: 'wallet' }))),
    ).toBe(ErrorCode.WALLET_INSUFFICIENT);
    expect((await kit.animals.findById(animal.id))?.status).toBe('reserved');
  });

  it('refuses the wallet while its flag is off', async () => {
    const kit = animalDepositTestKit(new FakePaymentProvider(), replaying());
    kit.wallet.enabled = false;
    const animal = await kit.seed();
    expect(
      await codeOf(kit.pay.execute(command(animal.id, { method: 'wallet' }))),
    ).toBe(ErrorCode.FEATURE_DISABLED);
  });

  it('refuses an online method while no provider takes payments', async () => {
    const kit = animalDepositTestKit(new FakePaymentProvider(), replaying());
    const animal = await kit.seed();
    const pay = new PayAnimalDepositUseCase(
      kit.animals,
      kit.payments,
      { activeProvider: undefined, forProvider: () => kit.provider },
      kit.applyStatus,
      kit.wallet,
      kit.notices,
      kit.config,
      kit.transactions,
      kit.idempotency,
      kit.clock,
    );
    expect(await codeOf(pay.execute(command(animal.id)))).toBe(
      ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE,
    );
  });

  it('refuses an animal that is not reserved', async () => {
    const kit = animalDepositTestKit(new FakePaymentProvider(), replaying());
    const animal = await kit.seed(Money.zero());
    expect(await codeOf(kit.pay.execute(command(animal.id)))).toBe(
      ErrorCode.ANIMAL_STATUS_CONFLICT,
    );
    const reserved = await kit.seed();
    await kit.animals.save(
      ReservedAnimalStateMachine.cancelByCustomer(reserved, kit.clock.now()),
    );
    expect(await codeOf(kit.pay.execute(command(reserved.id)))).toBe(
      ErrorCode.ANIMAL_STATUS_CONFLICT,
    );
  });

  it('refuses once the deposit is due', async () => {
    const kit = animalDepositTestKit(new FakePaymentProvider(), replaying());
    const animal = await kit.seed();
    kit.clock.set(new Date('2026-12-30T09:00:00Z'));
    expect(await codeOf(kit.pay.execute(command(animal.id)))).toBe(
      ErrorCode.ANIMAL_DEPOSIT_EXPIRED,
    );
    expect(kit.payments.attempts).toHaveLength(0);
  });

  it('opens a web payment with webLocale and a localized web return URL for ar and en', async () => {
    const kit = animalDepositTestKit(new FakePaymentProvider(), replaying());
    const animal = await kit.seed();

    const arabic = await kit.pay.execute(
      command(animal.id, {
        idempotencyKey: 'web-ar',
        channel: 'web',
        locale: 'ar',
      }),
    );
    expect(arabic.payment?.attempt.webLocale).toBe('ar');
    expect(arabic.payment?.nextAction?.returnUrl).toBe(
      `http://localhost/v1/webhooks/payments/fake/return/animal/${animal.id}/web/ar`,
    );

    const english = await kit.pay.execute(
      command(animal.id, {
        idempotencyKey: 'web-en',
        channel: 'web',
        locale: 'en',
      }),
    );
    expect(english.payment?.attempt.webLocale).toBe('en');
    expect(english.payment?.nextAction?.returnUrl).toBe(
      `http://localhost/v1/webhooks/payments/fake/return/animal/${animal.id}/web/en`,
    );
    expect(kit.payments.moves).toEqual([
      { id: arabic.payment?.attempt.id, to: 'cancelled' },
    ]);
  });

  it('switches cleanly between app and web on a new key and refuses the same key with another channel or locale', async () => {
    const kit = animalDepositTestKit(new FakePaymentProvider(), replaying());
    const animal = await kit.seed();

    const appAttempt = await kit.pay.execute(
      command(animal.id, { idempotencyKey: 'key-app', channel: 'app' }),
    );
    expect(appAttempt.payment?.attempt.webLocale).toBeUndefined();
    expect(appAttempt.payment?.nextAction?.returnUrl).toBe(
      `http://localhost/v1/webhooks/payments/fake/return/animal/${animal.id}`,
    );

    expect(
      await codeOf(
        kit.pay.execute(
          command(animal.id, {
            idempotencyKey: 'key-app',
            channel: 'web',
            locale: 'en',
          }),
        ),
      ),
    ).toBe(ErrorCode.IDEMPOTENCY_KEY_REUSED);

    const webAttempt = await kit.pay.execute(
      command(animal.id, {
        idempotencyKey: 'key-web',
        channel: 'web',
        locale: 'en',
      }),
    );
    expect(webAttempt.payment?.attempt.id).not.toBe(
      appAttempt.payment?.attempt.id,
    );
    expect(webAttempt.payment?.nextAction?.returnUrl).toBe(
      `http://localhost/v1/webhooks/payments/fake/return/animal/${animal.id}/web/en`,
    );

    expect(
      await codeOf(
        kit.pay.execute(
          command(animal.id, {
            idempotencyKey: 'key-web',
            channel: 'web',
            locale: 'ar',
          }),
        ),
      ),
    ).toBe(ErrorCode.IDEMPOTENCY_KEY_REUSED);

    const backToApp = await kit.pay.execute(
      command(animal.id, { idempotencyKey: 'key-app-2', channel: 'app' }),
    );
    expect(backToApp.payment?.attempt.webLocale).toBeUndefined();
    expect(backToApp.payment?.nextAction?.returnUrl).toBe(
      `http://localhost/v1/webhooks/payments/fake/return/animal/${animal.id}`,
    );
    expect(kit.payments.moves).toEqual([
      { id: appAttempt.payment?.attempt.id, to: 'cancelled' },
      { id: webAttempt.payment?.attempt.id, to: 'cancelled' },
    ]);
  });

  it("answers NOT_FOUND for another customer's animal", async () => {
    const kit = animalDepositTestKit(new FakePaymentProvider(), replaying());
    const animal = await kit.seed();
    expect(
      await codeOf(kit.pay.execute(command(animal.id, { userId: 'user-2' }))),
    ).toBe(ErrorCode.NOT_FOUND);
  });
});
