import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { FakePaymentProvider } from '@integrations/payments/testing';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import type { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { animalDepositTestKit } from './animal-deposit-test-kit.fake';
import { ANIMAL_DEPOSIT_REFUND_TOPIC } from './animal-deposit-refund-topic.constants';

/** Replays the first result of a key, as `IdempotencyRunner` does. */
function replaying(): Pick<IdempotencyRunner, 'runOnce' | 'stored'> {
  const outcomes = new Map<string, unknown>();
  return {
    runOnce: async <T>(op: string, key: string, work: () => Promise<T>) => {
      const id = `${op}:${key}`;
      if (outcomes.has(id)) return outcomes.get(id) as T;
      const result = await work();
      outcomes.set(id, result);
      return result;
    },
    stored: <T>(op: string, key: string) =>
      Promise.resolve((outcomes.get(`${op}:${key}`) as T | undefined) ?? null),
  };
}

async function setUp() {
  const provider = new FakePaymentProvider();
  const kit = animalDepositTestKit(provider, replaying());
  const animal = await kit.seed();
  const { payment } = await kit.pay.execute({
    userId: 'user-1',
    animalId: animal.id,
    idempotencyKey: 'key-1',
    method: 'card',
    channel: 'app',
    locale: 'ar',
  });
  if (payment === null) throw new Error('expected a payment');
  const attempt = payment.attempt;
  const decide = async (decision: 'captured' | 'failed') => {
    provider.resolve(attempt.id, decision);
    const status = await provider.getStatus({
      merchantReferenceId: attempt.id,
    });
    if (status === null) throw new Error('expected a status');
    return status;
  };
  const event = (eventId: string) => ({
    provider: 'fake' as const,
    eventId,
    paymentId: attempt.id,
    payloadHash: 'hash',
    receivedAt: kit.clock.now(),
  });
  return { kit, animal, attempt, decide, event };
}

describe('ApplyAnimalDepositPaymentStatusUseCase', () => {
  it('marks the deposit paid once when one capture event comes twice', async () => {
    const { kit, animal, attempt, decide, event } = await setUp();
    const status = await decide('captured');
    await kit.applyStatus.execute(attempt, status, event('evt-1'));
    await kit.applyStatus.execute(attempt, status, event('evt-1'));
    expect(await kit.animals.findById(animal.id)).toMatchObject({
      status: 'deposit_paid',
      depositPaidWith: 'card',
    });
    expect(kit.payments.moves).toEqual([{ id: attempt.id, to: 'captured' }]);
    expect(kit.notices.sent).toEqual([
      { kind: 'animal_deposit_paid', animalId: animal.id },
    ]);
  });

  it('refunds in full a capture that lands after the animal was cancelled', async () => {
    const { kit, animal, attempt, decide, event } = await setUp();
    const locked = await kit.animals.lockForWrite(animal.id);
    if (locked === null) throw new Error('expected the animal');
    await kit.animals.save(
      ReservedAnimalStateMachine.cancelByCustomer(locked, kit.clock.now()),
    );
    await kit.applyStatus.execute(
      attempt,
      await decide('captured'),
      event('evt-1'),
    );
    expect((await kit.animals.findById(animal.id))?.status).toBe('cancelled');
    expect(kit.payments.refunds.get(attempt.id)).toEqual({
      reason: 'late_capture',
      providerRef: null,
    });
    expect(
      kit.outbox.rows.filter((r) => r.topic === ANIMAL_DEPOSIT_REFUND_TOPIC),
    ).toEqual([
      expect.objectContaining({
        payload: { paymentId: attempt.id, animalId: animal.id, kind: 'late' },
      }),
    ]);
    expect(kit.audit.rows).toEqual([
      expect.objectContaining({ action: 'payments.payment.late_captured' }),
    ]);
    expect(kit.notices.sent).toEqual([]);
  });

  it('refunds in full a capture that lands after the deposit expired', async () => {
    const { kit, animal, attempt, decide, event } = await setUp();
    const locked = await kit.animals.lockForWrite(animal.id);
    if (locked?.depositDueAt == null) throw new Error('expected a due time');
    await kit.animals.save(
      ReservedAnimalStateMachine.expireDeposit(locked, locked.depositDueAt),
    );
    await kit.applyStatus.execute(
      attempt,
      await decide('captured'),
      event('evt-1'),
    );
    expect((await kit.animals.findById(animal.id))?.status).toBe('cancelled');
    expect(kit.payments.refunds.get(attempt.id)).toEqual({
      reason: 'late_capture',
      providerRef: null,
    });
    expect(kit.notices.sent).toEqual([]);
  });

  it('moves a failed attempt and leaves the animal reserved', async () => {
    const { kit, animal, attempt, decide, event } = await setUp();
    await kit.applyStatus.execute(
      attempt,
      await decide('failed'),
      event('evt-1'),
    );
    expect(kit.payments.moves).toEqual([{ id: attempt.id, to: 'failed' }]);
    expect((await kit.animals.findById(animal.id))?.status).toBe('reserved');
  });

  it('refuses a status whose amount disagrees with the attempt', async () => {
    const { kit, attempt, decide } = await setUp();
    const status = { ...(await decide('captured')), amount: Money.of(1) };
    await expect(
      kit.applyStatus.execute(attempt, status),
    ).rejects.toMatchObject({
      code: ErrorCode.SERVICE_UNAVAILABLE,
    });
    expect(kit.payments.moves).toEqual([]);
  });
});
