import type { PaymentRepository } from '@modules/payments';

/**
 * Cancels every deposit attempt of the animal still `initiated` (C9: a new attempt, the
 * deposit paid another way, the animal expired or cancelled). Call under the animal's
 * lock. The provider has no cancel call: a capture that lands later is late and refunded
 * whole (`ApplyAnimalDepositPaymentStatusUseCase`).
 */
export async function cancelOpenAnimalDepositPayments(
  payments: Pick<
    PaymentRepository,
    'listOfReservedAnimal' | 'lockForWrite' | 'move'
  >,
  animalId: string,
): Promise<void> {
  for (const attempt of await payments.listOfReservedAnimal(animalId)) {
    if (attempt.status !== 'initiated') continue;
    const locked = await payments.lockForWrite(attempt.id);
    if (locked?.status === 'initiated')
      await payments.move(locked, 'cancelled');
  }
}
