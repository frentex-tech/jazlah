import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import { FeatureFlagsService } from '@modules/settings';
import { depositDueSoonLead } from '../domain/deposit-due-soon-lead';
import { isDepositDueSoon } from '../domain/is-deposit-due-soon';
import {
  ANIMAL_DEPOSIT_DEADLINES,
  type AnimalDepositDeadlines,
} from '../domain/ports/animal-deposit-deadlines.port';
import {
  ANIMAL_NOTICES,
  type AnimalNotices,
} from '../domain/ports/animal-notices.port';
import {
  RESERVED_ANIMAL_SETTINGS,
  type ReservedAnimalSettings,
} from '../domain/ports/reserved-animal-settings.port';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import {
  VISIT_EARNINGS,
  type VisitEarnings,
} from '../domain/ports/visit-earnings.port';
import { cancelledAnimalEarnings } from '../domain/visit-earnings-of';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import { cancelOpenAnimalDepositPayments } from './cancel-open-animal-deposit-payments';

/** Animals handled per step and run; the rest wait a minute. */
const BATCH = 100;

/**
 * The deposit pay window (animals.md §7), run every minute; nothing while `visits` is off.
 * 1. Each `reserved` animal past `depositDueAt`, in its own transaction under its lock:
 *    `cancelled` (`deposit_expired`, `expireDeposit`), its open payment attempts cancelled
 *    (a capture landing later is refunded whole), `animal_deposit_expired`, E2 for a credit
 *    it took (visits.md §4.4). Rechecked
 *    under the lock, so a rerun or a payment in between changes nothing.
 * 2. Each `reserved` animal within the lead (`depositDueSoonLead(depositPayHours)`) of
 *    `depositDueAt`: `animal_deposit_due_soon` once, claimed by a conditional update of
 *    `dueSoonNotifiedAt` in the notice's transaction.
 */
@Injectable()
export class ExpireAnimalDepositsUseCase {
  constructor(
    @Inject(FeatureFlagsService)
    private readonly flags: Pick<FeatureFlagsService, 'isEnabled'>,
    @Inject(ANIMAL_DEPOSIT_DEADLINES)
    private readonly deadlines: AnimalDepositDeadlines,
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<
      ReservedAnimalRepository,
      'findById' | 'lockForWrite' | 'save'
    >,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'listOfReservedAnimal' | 'lockForWrite' | 'move'
    >,
    @Inject(ANIMAL_NOTICES) private readonly notices: AnimalNotices,
    @Inject(RESERVED_ANIMAL_SETTINGS)
    private readonly settings: Pick<ReservedAnimalSettings, 'depositPayHours'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(VISIT_EARNINGS) private readonly earnings: VisitEarnings,
  ) {}

  async execute(signal?: AbortSignal): Promise<void> {
    if (!(await this.flags.isEnabled('visits'))) return;
    const now = this.clock.now();
    for (const id of await this.deadlines.dueForExpiry(now, BATCH)) {
      if (signal?.aborted === true) return;
      await this.transactions.run(async () => {
        const animal = await this.animals.lockForWrite(id);
        if (
          animal?.status !== 'reserved' ||
          animal.depositDueAt === null ||
          animal.depositDueAt.getTime() > now.getTime()
        )
          return;
        const expired = await this.animals.save(
          ReservedAnimalStateMachine.expireDeposit(animal, now),
        );
        await cancelOpenAnimalDepositPayments(this.payments, id);
        await this.notices.depositExpired(expired);
        for (const entry of cancelledAnimalEarnings(expired))
          await this.earnings.earned(entry);
      });
    }
    const payHours = await this.settings.depositPayHours();
    const until = new Date(now.getTime() + depositDueSoonLead(payHours));
    for (const id of await this.deadlines.dueSoon(now, until, BATCH)) {
      if (signal?.aborted === true) return;
      await this.transactions.run(async () => {
        const animal = await this.animals.findById(id);
        if (
          animal?.depositDueAt == null ||
          !isDepositDueSoon(animal.depositDueAt, now, payHours) ||
          !(await this.deadlines.claimDueSoon(id, now))
        )
          return;
        await this.notices.depositDueSoon(animal, now);
      });
    }
  }
}
