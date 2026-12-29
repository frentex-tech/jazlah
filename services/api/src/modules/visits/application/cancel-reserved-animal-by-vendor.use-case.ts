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
  ANIMAL_DEPOSIT_REFUNDS,
  type AnimalDepositRefunds,
} from '../domain/ports/animal-deposit-refunds.port';
import {
  ANIMAL_NOTICES,
  type AnimalNotices,
} from '../domain/ports/animal-notices.port';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import {
  VISIT_SCHEDULE,
  type VisitSchedule,
} from '../domain/ports/visit-schedule.port';
import { assertVisitsEnabled } from './assert-visits-enabled';
import { cancelOpenAnimalDepositPayments } from './cancel-open-animal-deposit-payments';
import type { CancelReservedAnimalByVendorCommand } from './cancel-reserved-animal-by-vendor-command.type';
import { loadOneAnimalView } from './load-one-animal-view';
import { ReservedAnimalViewLoader } from './reserved-animal-view-loader';
import type { ReservedAnimalView } from './reserved-animal-view.type';

/**
 * The vendor cancels an animal while `reserved` or `deposit_paid` (animals.md §4.1), with
 * the note shown to the customer. A paid deposit is refunded in full (`refundStatus`); the
 * refund and the customer's notice are written in the same transaction (wallet ledger,
 * outbox), so they happen exactly when the cancel commits; so is E2 for a credit the
 * animal took (visits.md §4.4). NOT_FOUND for another vendor's.
 * A card/mada deposit attempt still `initiated` is cancelled under the animal's lock (C9).
 */
@Injectable()
export class CancelReservedAnimalByVendorUseCase {
  constructor(
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<
      ReservedAnimalRepository,
      'findForVendor' | 'lockForWrite' | 'save'
    >,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'listOfReservedAnimal' | 'lockForWrite' | 'move'
    >,
    @Inject(ANIMAL_DEPOSIT_REFUNDS)
    private readonly refunds: AnimalDepositRefunds,
    @Inject(ANIMAL_NOTICES)
    private readonly notices: Pick<AnimalNotices, 'cancelledByVendor'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ReservedAnimalViewLoader)
    private readonly views: Pick<ReservedAnimalViewLoader, 'load'>,
    @Inject(VISIT_SCHEDULE)
    private readonly schedule: Pick<VisitSchedule, 'vendor'>,
    @Inject(VISIT_EARNINGS) private readonly earnings: VisitEarnings,
  ) {}

  async execute(
    input: CancelReservedAnimalByVendorCommand,
  ): Promise<ReservedAnimalView> {
    await assertVisitsEnabled(this.schedule, input.vendorId);
    const animal = await this.transactions.run(async () => {
      const owned = await this.animals.findForVendor(
        input.animalId,
        input.vendorId,
      );
      const locked =
        owned === null ? null : await this.animals.lockForWrite(owned.id);
      if (locked === null) throw new AppError(ErrorCode.NOT_FOUND);
      const saved = await this.animals.save(
        ReservedAnimalStateMachine.cancelByVendor(
          locked,
          input.note,
          this.clock.now(),
        ),
      );
      await cancelOpenAnimalDepositPayments(this.payments, saved.id);
      if (saved.refundStatus !== null) await this.refunds.refund(saved);
      await this.notices.cancelledByVendor(saved);
      for (const entry of cancelledAnimalEarnings(saved))
        await this.earnings.earned(entry);
      return saved;
    });
    return loadOneAnimalView(this.views, animal, 'vendor');
  }
}
