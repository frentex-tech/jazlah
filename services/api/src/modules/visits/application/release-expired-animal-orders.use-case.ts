import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { ExpireOrderUseCase } from '@modules/orders';
import {
  RESERVED_ANIMAL_ORDERS,
  type ReservedAnimalOrders,
} from '../domain/ports/reserved-animal-orders.port';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import type { ReservedAnimal } from '../domain/reserved-animal.type';
import { FollowAnimalOrderUseCase } from './follow-animal-order.use-case';

/**
 * Before an animal is shown or scheduled: a scheduled animal whose order is still
 * `pending_payment` past its payment window has that order expired (`ExpireOrderUseCase`,
 * as the order routes do lazily) and follows it back to `deposit_paid` at once
 * (`FollowAnimalOrderUseCase`, idempotent, so the queued order-events job changes nothing
 * after). Orders still in their window are not locked. Returns the animals as they are now,
 * in order (#1089, animals.md §4.3).
 */
@Injectable()
export class ReleaseExpiredAnimalOrdersUseCase {
  constructor(
    @Inject(RESERVED_ANIMAL_ORDERS)
    private readonly orders: ReservedAnimalOrders,
    @Inject(ExpireOrderUseCase)
    private readonly expiry: Pick<ExpireOrderUseCase, 'execute'>,
    @Inject(FollowAnimalOrderUseCase)
    private readonly follow: Pick<FollowAnimalOrderUseCase, 'execute'>,
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<ReservedAnimalRepository, 'findById'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    animals: readonly ReservedAnimal[],
  ): Promise<readonly ReservedAnimal[]> {
    const scheduled = animals.flatMap((a) =>
      a.status === 'scheduled' && a.orderId !== null ? [a.orderId] : [],
    );
    if (scheduled.length === 0) return animals;
    const orders = await this.orders.ordersOf(scheduled);
    const now = this.clock.now();
    const released = new Set<string>();
    for (const order of orders.values()) {
      if (
        order.status !== 'pending_payment' ||
        order.expiresAt === null ||
        order.expiresAt >= now
      )
        continue;
      const after = await this.expiry.execute(order.id);
      if (after?.status !== 'cancelled') continue;
      await this.follow.execute({ orderId: order.id, to: 'cancelled' });
      released.add(order.id);
    }
    if (released.size === 0) return animals;
    return Promise.all(
      animals.map(async (a) =>
        a.orderId !== null && released.has(a.orderId)
          ? ((await this.animals.findById(a.id)) ?? a)
          : a,
      ),
    );
  }
}
