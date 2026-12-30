import { Inject, Injectable } from '@nestjs/common';
import type { OccasionAnimalRelease } from '@modules/occasions';
import { FindOrderUseCase } from '@modules/orders';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';

/**
 * An occasion request linked to an animal was cancelled (paid or not) or expired: the
 * animal goes back to `deposit_paid` with its deposit and credit (animals.md C10,
 * `ReservedAnimalStateMachine.occasionReleased`), but only before slaughter: when the
 * request's order (`orderId`, given when an order ended it) was already slaughtered, the
 * animal becomes `slaughtered` instead and the vendor keeps its deposit and credit
 * (`FollowAnimalOrderUseCase` writes E2/E3). Runs inside the occasion's transaction
 * (`OCCASION_ANIMAL_RELEASE`), under the animal's lock. Idempotent: no linked animal, one
 * already released or one `slaughtered` changes nothing.
 */
@Injectable()
export class ReleaseOccasionAnimalUseCase implements OccasionAnimalRelease {
  constructor(
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<
      ReservedAnimalRepository,
      'findByOccasionRequestId' | 'lockForWrite' | 'save'
    >,
    @Inject(FindOrderUseCase)
    private readonly orders: Pick<FindOrderUseCase, 'execute'>,
  ) {}

  async release(requestId: string, orderId?: string): Promise<void> {
    const linked = await this.animals.findByOccasionRequestId(requestId);
    const locked =
      linked === null ? null : await this.animals.lockForWrite(linked.id);
    if (
      locked?.status !== 'linked_occasion' ||
      locked.occasionRequestId !== requestId
    )
      return;
    const slaughteredAt =
      orderId === undefined
        ? null
        : (await this.orders.execute(orderId)).slaughteredAt;
    await this.animals.save(
      slaughteredAt !== null
        ? ReservedAnimalStateMachine.markSlaughtered(locked, slaughteredAt)
        : ReservedAnimalStateMachine.occasionReleased(locked),
    );
  }
}
