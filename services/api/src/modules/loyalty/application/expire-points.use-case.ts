import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { balanceAfter } from '../domain/balance-after';
import { pointsDueToExpire } from '../domain/points-due-to-expire';
import {
  POINTS_LEDGER,
  type PointsLedgerRepository,
} from '../domain/ports/points-ledger.repository.port';

const BATCH = 200;

/**
 * Expires the points past their date (FR-LOY-02), one customer per transaction under the
 * account lock: what is due (`pointsDueToExpire`, never more than the balance) becomes
 * one `expire` entry, at most one per customer per Riyadh day
 * (`expire:<userId>:<day>`). Running again the same day changes nothing.
 */
@Injectable()
export class ExpirePointsUseCase {
  constructor(
    @Inject(POINTS_LEDGER) private readonly ledger: PointsLedgerRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(): Promise<void> {
    const now = this.clock.now();
    const day = RiyadhCalendar.dateOf(now);
    let after: string | null = null;
    for (;;) {
      const holders = await this.ledger.holdersWithExpiredPoints(
        now,
        after,
        BATCH,
      );
      for (const userId of holders) await this.expire(userId, now, day);
      if (holders.length < BATCH) return;
      after = holders[holders.length - 1];
    }
  }

  private expire(userId: string, now: Date, day: string): Promise<void> {
    return this.transactions.run(async () => {
      const key = `expire:${userId}:${day}`;
      const balance = await this.ledger.lockAccount(userId);
      if ((await this.ledger.findByKey(key)) !== null) return;
      const due = Math.min(
        balance,
        pointsDueToExpire(await this.ledger.totalsAt(userId, now)),
      );
      if (due <= 0) return;
      await this.ledger.append(
        {
          userId,
          type: 'expire',
          points: -due,
          orderId: null,
          note: null,
          expiresAt: null,
          idempotencyKey: key,
        },
        balanceAfter(balance, -due),
      );
    });
  }
}
