import { Money } from '@common/money/money';
import { FakePaymentProvider } from '@integrations/payments/testing';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import type { ReservedAnimal } from '../domain/reserved-animal.type';
import { animalDepositTestKit } from './animal-deposit-test-kit.fake';
import { ANIMAL_DEPOSIT_REFUND_TOPIC } from './animal-deposit-refund-topic.constants';

type Kit = ReturnType<typeof animalDepositTestKit<FakePaymentProvider>>;

async function vendorCancel(
  kit: Kit,
  animalId: string,
): Promise<ReservedAnimal> {
  const animal = await kit.animals.lockForWrite(animalId);
  if (animal === null) throw new Error('expected the animal');
  return kit.animals.save(
    ReservedAnimalStateMachine.cancelByVendor(
      animal,
      'الحيوان مرض',
      kit.clock.now(),
    ),
  );
}

describe('RefundAnimalDepositUseCase', () => {
  it('gives a wallet deposit back once, however often it is asked', async () => {
    const kit = animalDepositTestKit(new FakePaymentProvider());
    kit.wallet.balance = Money.of(50_000);
    const animal = await kit.seed();
    await kit.pay.execute({
      userId: 'user-1',
      animalId: animal.id,
      idempotencyKey: 'key-1',
      method: 'wallet',
      channel: 'app',
      locale: 'ar',
    });
    const cancelled = await vendorCancel(kit, animal.id);
    await kit.refunds.refund(cancelled);
    await kit.refunds.refund(cancelled);
    expect(kit.wallet.balance.halalas).toBe(50_000);
    expect(kit.wallet.moves.filter((m) => m.kind === 'give_back')).toEqual([
      { kind: 'give_back', animalId: animal.id, amount: 50_000 },
    ]);
  });

  it('starts one provider refund of the captured card payment, however often it is asked', async () => {
    const provider = new FakePaymentProvider();
    const kit = animalDepositTestKit(provider);
    const animal = await kit.seed();
    const { payment } = await kit.pay.execute({
      userId: 'user-1',
      animalId: animal.id,
      idempotencyKey: 'key-1',
      method: 'mada',
      channel: 'app',
      locale: 'ar',
    });
    const id = payment?.attempt.id ?? '';
    provider.resolve(id, 'captured');
    const status = await provider.getStatus({ merchantReferenceId: id });
    if (payment === null || status === null)
      throw new Error('expected a payment');
    await kit.applyStatus.execute(payment.attempt, status);
    const cancelled = await vendorCancel(kit, animal.id);
    expect(cancelled.refundStatus).toBe('pending');
    await kit.refunds.refund(cancelled);
    await kit.refunds.refund(cancelled);
    expect([...kit.payments.refunds]).toEqual([
      [id, { reason: 'animal_deposit_refund', providerRef: null }],
    ]);
    expect(
      kit.outbox.rows.filter((r) => r.topic === ANIMAL_DEPOSIT_REFUND_TOPIC),
    ).toEqual([
      expect.objectContaining({
        payload: { paymentId: id, animalId: animal.id, kind: 'deposit' },
      }),
    ]);
  });

  it('refunds nothing when no deposit was paid', async () => {
    const kit = animalDepositTestKit(new FakePaymentProvider());
    const animal = await kit.seed();
    await kit.refunds.refund(await vendorCancel(kit, animal.id));
    expect(kit.payments.refunds.size).toBe(0);
    expect(kit.wallet.moves).toEqual([]);
    expect(kit.outbox.rows).toEqual([]);
  });
});
