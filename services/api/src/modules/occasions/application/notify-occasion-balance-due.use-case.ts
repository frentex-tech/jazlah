import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { OCCASION_BALANCE_NOTICE_LEAD_MS } from '../domain/occasion-balance-notice-lead-ms.constants';
import {
  OCCASION_NOTICES,
  type OccasionNotices,
} from '../domain/ports/occasion-notices.port';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';

/**
 * The balance-due job's body (contract §6.3, §10; runs whatever the flag). For each
 * `deposit_paid` request whose balance is still due within 24 h: before `balanceDueAt`,
 * `occasion_balance_due` (the outbox key makes it once); from `balanceDueAt`, the
 * conditional overdue mark with its `balance_overdue` row and `occasion_balance_overdue`,
 * once. Each request in its own transaction; nothing is cancelled. Returns how many it
 * marked overdue.
 */
@Injectable()
export class NotifyOccasionBalanceDueUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'listBalanceDue' | 'markBalanceOverdueIfDue' | 'lockForWrite'
    >,
    @Inject(OCCASION_NOTICES) private readonly notices: OccasionNotices,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(): Promise<number> {
    const now = this.clock.now();
    const due = await this.requests.listBalanceDue(
      new Date(now.getTime() + OCCASION_BALANCE_NOTICE_LEAD_MS),
    );
    let overdue = 0;
    for (const { id, balanceDueAt } of due) {
      const marked = await this.transactions.run(async () => {
        if (balanceDueAt.getTime() <= now.getTime()) {
          const request = await this.requests.markBalanceOverdueIfDue(id, now);
          if (request !== null)
            await this.notices.balanceOverdue(request, balanceDueAt);
          return request !== null;
        }
        const request = await this.requests.lockForWrite(id);
        // Paid or set to cash since the list: nothing is due any more.
        if (
          request?.status === 'deposit_paid' &&
          request.balanceMethod !== 'cod'
        )
          await this.notices.balanceDue(request, balanceDueAt);
        return false;
      });
      if (marked) overdue += 1;
    }
    return overdue;
  }
}
