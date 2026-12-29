import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import {
  VISIT_EARNINGS,
  type VisitEarnings,
} from '../domain/ports/visit-earnings.port';
import { cancelledAnimalEarnings } from '../domain/visit-earnings-of';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import {
  ANIMAL_NOTICES,
  type AnimalNotices,
} from '../domain/ports/animal-notices.port';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import { cancelOpenAnimalDepositPayments } from './cancel-open-animal-deposit-payments';
import type { CustomerAnimalRef } from './customer-animal-ref.type';
import { loadOneAnimalView } from './load-one-animal-view';
import { ReservedAnimalViewLoader } from './reserved-animal-view-loader';
import type { ReservedAnimalView } from './reserved-animal-view.type';

/**
 * The customer cancels an animal while `reserved` or `deposit_paid` (animals.md §4.2). A
 * paid deposit is forfeited: no refund. The vendor's notice and what the vendor earns (E2
 * the credit, E3 the paid deposit, visits.md §4.4) are written in the same transaction
 * (outbox). NOT_FOUND for another customer's. A card/mada deposit attempt
 * still `initiated` is cancelled under the animal's lock (C9; a capture landing later is
 * refunded whole).
 */
@Injectable()
export class CancelMyReservedAnimalUseCase {
  constructor(
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<
      ReservedAnimalRepository,
      'findForUser' | 'lockForWrite' | 'save'
    >,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'listOfReservedAnimal' | 'lockForWrite' | 'move'
    >,
    @Inject(ANIMAL_NOTICES)
    private readonly notices: Pick<AnimalNotices, 'cancelledByCustomer'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ReservedAnimalViewLoader)
    private readonly views: Pick<ReservedAnimalViewLoader, 'load'>,
    @Inject(VISIT_EARNINGS) private readonly earnings: VisitEarnings,
  ) {}

  async execute(input: CustomerAnimalRef): Promise<ReservedAnimalView> {
    const animal = await this.transactions.run(async () => {
      const owned = await this.animals.findForUser(
        input.animalId,
        input.userId,
      );
      const locked =
        owned === null ? null : await this.animals.lockForWrite(owned.id);
      if (locked === null) throw new AppError(ErrorCode.NOT_FOUND);
      const saved = await this.animals.save(
        ReservedAnimalStateMachine.cancelByCustomer(locked, this.clock.now()),
      );
      await cancelOpenAnimalDepositPayments(this.payments, saved.id);
      await this.notices.cancelledByCustomer(saved);
      for (const entry of cancelledAnimalEarnings(saved))
        await this.earnings.earned(entry);
      return saved;
    });
    return loadOneAnimalView(this.views, animal, 'customer');
  }
}
