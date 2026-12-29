import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { FindOrderUseCase } from '@modules/orders';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import type { AnimalOrderChange } from './animal-order-change.type';

/**
 * Moves a scheduled animal with its order (animals.md §2.1), under the animal's lock:
 * cancelled (an unpaid order's expiry too) before slaughter (no `slaughteredAt`) →
 * `deposit_paid` (`orderReleased`), the customer can schedule again; slaughtered
 * (`preparing`, which a carcass order enters only with its slaughter time), delivered,
 * collected, or cancelled after slaughter → `slaughtered`. Idempotent: an animal no
 * longer `scheduled` with this order is left alone, so a repeat changes nothing.
 */
@Injectable()
export class FollowAnimalOrderUseCase {
  constructor(
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<
      ReservedAnimalRepository,
      'findByOrderId' | 'lockForWrite' | 'save'
    >,
    @Inject(FindOrderUseCase)
    private readonly orders: Pick<FindOrderUseCase, 'execute'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(change: AnimalOrderChange): Promise<void> {
    const found = await this.animals.findByOrderId(change.orderId);
    if (found === null) return;
    const slaughtered =
      change.to !== 'cancelled' ||
      (await this.orders.execute(change.orderId)).slaughteredAt !== null;
    await this.transactions.run(async () => {
      const animal = await this.animals.lockForWrite(found.id);
      if (animal?.status !== 'scheduled' || animal.orderId !== change.orderId)
        return;
      await this.animals.save(
        slaughtered
          ? ReservedAnimalStateMachine.markSlaughtered(animal, this.clock.now())
          : ReservedAnimalStateMachine.orderReleased(animal),
      );
    });
  }
}
