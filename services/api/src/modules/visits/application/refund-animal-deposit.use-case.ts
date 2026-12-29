import { Inject, Injectable } from '@nestjs/common';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import type { AnimalDepositRefunds } from '../domain/ports/animal-deposit-refunds.port';
import {
  ANIMAL_DEPOSIT_WALLET,
  type AnimalDepositWallet,
} from '../domain/ports/animal-deposit-wallet.port';
import type { ReservedAnimal } from '../domain/reserved-animal.type';
import { ANIMAL_DEPOSIT_REFUND_TOPIC } from './animal-deposit-refund-topic.constants';

/**
 * `ANIMAL_DEPOSIT_REFUNDS`: a vendor-cancelled paid deposit back in full to its method
 * (animals.md §4.1), in the caller's transaction under the animal's lock:
 * - `wallet`: one `animal_deposit_refund` credit, keyed by the animal (already `refunded`).
 * - `mada`/`card`: the captured payment that paid it gets its one `refunds` row
 *   (`animal_deposit_refund`, `pending`) and an outbox message on
 *   `payments.animal-deposit-refund`; the deposit job sends it and marks the animal
 *   `refunded`. A payment that already has its refund is skipped, so a repeat refunds
 *   nothing twice.
 * Nothing happens without a paid deposit (`refundStatus` null).
 */
@Injectable()
export class RefundAnimalDepositUseCase implements AnimalDepositRefunds {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'listOfReservedAnimal' | 'lateRefundOf' | 'startRefund'
    >,
    @Inject(ANIMAL_DEPOSIT_WALLET) private readonly wallet: AnimalDepositWallet,
    @Inject(OutboxWriter) private readonly outbox: Pick<OutboxWriter, 'write'>,
  ) {}

  async refund(animal: ReservedAnimal): Promise<void> {
    if (animal.refundStatus === null || animal.depositPaidWith === null) return;
    if (animal.depositPaidWith === 'wallet') {
      await this.wallet.giveBack(animal.userId, animal.id, animal.deposit);
      return;
    }
    for (const payment of await this.payments.listOfReservedAnimal(animal.id)) {
      if (payment.status !== 'captured') continue;
      // A captured payment with a refund row is a late capture, or this refund already started.
      if ((await this.payments.lateRefundOf(payment.id)) !== null) continue;
      await this.payments.startRefund(payment, 'animal_deposit_refund');
      await this.outbox.write(
        `animal-deposit-refund:${payment.id}`,
        ANIMAL_DEPOSIT_REFUND_TOPIC,
        { paymentId: payment.id, animalId: animal.id, kind: 'deposit' },
      );
      return;
    }
  }
}
