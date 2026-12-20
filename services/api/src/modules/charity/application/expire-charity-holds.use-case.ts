import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import { CHARITY_HOLD_BATCH } from '../domain/charity-hold.constants';
import { cancelOpenCharityPayment } from './cancel-open-charity-payment';
import {
  CHARITY_CONTRIBUTIONS,
  type CharityContributionRepository,
} from '../domain/ports/charity-contribution.repository.port';
import {
  CHARITY_SACRIFICES,
  type CharitySacrificeRepository,
} from '../domain/ports/charity-sacrifice.repository.port';

/**
 * Fails pending contributions whose hold ended (one batch; the job runs every minute),
 * each in its own transaction under the sacrifice's then the contribution's lock: an
 * unfinished payment is cancelled. Shares free themselves when the hold ends (they stop
 * counting); this makes the contribution say so. A capture arriving later is applied
 * by `ApplyCharityPaymentStatusUseCase` (taken again if the shares are free, else
 * refunded). Returns how many it failed.
 */
@Injectable()
export class ExpireCharityHoldsUseCase {
  constructor(
    @Inject(CHARITY_SACRIFICES)
    private readonly sacrifices: Pick<
      CharitySacrificeRepository,
      'lockSacrifice'
    >,
    @Inject(CHARITY_CONTRIBUTIONS)
    private readonly contributions: Pick<
      CharityContributionRepository,
      'expiredHolds' | 'lockContribution' | 'markFailed'
    >,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'latestOfCharityContribution' | 'lockForWrite' | 'move'
    >,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(): Promise<number> {
    const now = this.clock.now();
    const expired = await this.contributions.expiredHolds(
      now,
      CHARITY_HOLD_BATCH,
    );
    let failed = 0;
    for (const { id, sacrificeId } of expired) {
      const done = await this.transactions.run(async () => {
        await this.sacrifices.lockSacrifice(sacrificeId, now);
        const contribution = await this.contributions.lockContribution(id);
        if (
          contribution?.status !== 'pending_payment' ||
          contribution.expiresAt === null ||
          contribution.expiresAt > now
        )
          return false;
        await cancelOpenCharityPayment(this.payments, id);
        await this.contributions.markFailed(id);
        return true;
      });
      if (done) failed += 1;
    }
    return failed;
  }
}
