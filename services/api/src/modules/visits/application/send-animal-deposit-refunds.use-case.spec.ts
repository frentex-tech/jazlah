import { FakePaymentProvider } from '@integrations/payments/testing';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import { animalDepositTestKit } from './animal-deposit-test-kit.fake';
import { ANIMAL_DEPOSIT_REFUND_TOPIC } from './animal-deposit-refund-topic.constants';

/** A card deposit captured, then the animal vendor-cancelled with its refund pending. */
async function setUp() {
  const provider = new FakePaymentProvider();
  const kit = animalDepositTestKit(provider);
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
  const id = payment.attempt.id;
  provider.resolve(id, 'captured');
  const status = await provider.getStatus({ merchantReferenceId: id });
  if (status === null) throw new Error('expected a status');
  await kit.applyStatus.execute(payment.attempt, status);
  const locked = await kit.animals.lockForWrite(animal.id);
  if (locked === null) throw new Error('expected the animal');
  const cancelled = await kit.animals.save(
    ReservedAnimalStateMachine.cancelByVendor(
      locked,
      'الحيوان مرض',
      kit.clock.now(),
    ),
  );
  await kit.refunds.refund(cancelled);
  return { kit, provider, animal, id };
}

describe('SendAnimalDepositRefundsUseCase', () => {
  it('sends the refund once, then marks the payment and the animal refunded', async () => {
    const { kit, provider, animal, id } = await setUp();
    await kit.sendRefunds.execute();
    await kit.sendRefunds.execute();
    expect(provider.calls.filter((c) => c.operation === 'refund')).toEqual([
      { operation: 'refund', paymentId: id },
    ]);
    expect(kit.payments.moves.at(-1)).toEqual({ id, to: 'refunded' });
    expect(await kit.payments.hasPendingRefund(id)).toBe(false);
    expect((await kit.animals.findById(animal.id))?.refundStatus).toBe(
      'refunded',
    );
    expect(await kit.outbox.pending(ANIMAL_DEPOSIT_REFUND_TOPIC)).toEqual([]);
  });

  it('keeps the refund pending while the provider is unavailable', async () => {
    const { kit, provider, animal, id } = await setUp();
    provider.failRefund = true;
    await expect(kit.sendRefunds.execute()).rejects.toBeInstanceOf(
      AggregateError,
    );
    expect(await kit.payments.hasPendingRefund(id)).toBe(true);
    expect((await kit.animals.findById(animal.id))?.refundStatus).toBe(
      'pending',
    );
    expect(await kit.outbox.pending(ANIMAL_DEPOSIT_REFUND_TOPIC)).toHaveLength(
      1,
    );
  });

  it('gives up on a message that can never go, audited', async () => {
    const kit = animalDepositTestKit(new FakePaymentProvider());
    await kit.outbox.write('bad', ANIMAL_DEPOSIT_REFUND_TOPIC, {
      paymentId: 'gone',
    });
    await kit.sendRefunds.execute();
    expect(await kit.outbox.pending(ANIMAL_DEPOSIT_REFUND_TOPIC)).toEqual([]);
    expect(kit.audit.rows).toEqual([
      expect.objectContaining({
        action: 'payments.animal_deposit_refund.failed',
      }),
    ]);
  });
});
