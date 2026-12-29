import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { FindOrderUseCase } from '@modules/orders';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import {
  VISIT_EARNINGS,
  type VisitEarnings,
} from '../domain/ports/visit-earnings.port';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import { unsoldSlaughteredAnimalEarnings } from '../domain/visit-earnings-of';
import type { AnimalOrderChange } from './animal-order-change.type';

/**
 * Moves a scheduled animal with its order (animals.md §2.1), under the animal's lock:
 * cancelled (an unpaid order's expiry too) before slaughter (no `slaughteredAt`) →
 * `deposit_paid` (`orderReleased`), the customer can schedule again; slaughtered
 * (`preparing`, which a carcass order enters only with its slaughter time), delivered,
 * collected, or cancelled or returned after slaughter → `slaughtered`. When the order
 * ends cancelled or returned after slaughter, the vendor keeps the credit (E2) and a paid
 * deposit (E3) (visits.md §4.4), in the same transaction. Idempotent: a repeat changes
 * nothing, and the earnings are keyed once per animal.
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
    @Inject(VISIT_EARNINGS) private readonly earnings: VisitEarnings,
  ) {}

  async execute(change: AnimalOrderChange): Promise<void> {
    const found = await this.animals.findByOrderId(change.orderId);
    if (found === null) return;
    const unsold = change.to === 'cancelled' || change.to === 'returned';
    const slaughtered =
      !unsold ||
      change.to === 'returned' ||
      (await this.orders.execute(change.orderId)).slaughteredAt !== null;
    await this.transactions.run(async () => {
      const animal = await this.animals.lockForWrite(found.id);
      if (animal === null || animal.orderId !== change.orderId) return;
      let current = animal;
      if (animal.status === 'scheduled') {
        current = slaughtered
          ? ReservedAnimalStateMachine.markSlaughtered(animal, this.clock.now())
          : ReservedAnimalStateMachine.orderReleased(animal);
        await this.animals.save(current);
      }
      // The order earns nothing now, so the slaughtered animal's credit and deposit stay the vendor's (H1).
      if (unsold)
        for (const entry of unsoldSlaughteredAnimalEarnings(current))
          await this.earnings.earned(entry);
    });
  }
}
