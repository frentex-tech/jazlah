import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  isRefundOverdue,
  REFUND_OVERDUE_AFTER_MS,
} from '../domain/is-refund-overdue';
import {
  REFUND_REPOSITORY,
  type RefundRepository,
} from '../domain/ports/refund.repository.port';
import type { RefundView } from '../domain/refund-view.type';

/** Lists card refunds that failed or have been pending past the overdue threshold (24h), oldest first (#748). */
@Injectable()
export class ListStuckCardRefundsUseCase {
  constructor(
    @Inject(REFUND_REPOSITORY)
    private readonly refunds: Pick<RefundRepository, 'listStuckCard'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(limit = 50): Promise<RefundView[]> {
    const now = this.clock.now();
    const overdueBefore = new Date(now.getTime() - REFUND_OVERDUE_AFTER_MS);
    const rows = await this.refunds.listStuckCard(overdueBefore, limit);
    return rows.map((refund) => ({
      ...refund,
      overdue: isRefundOverdue(refund, now),
    }));
  }
}
