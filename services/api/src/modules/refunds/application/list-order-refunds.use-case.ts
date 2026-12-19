import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { isRefundOverdue } from '../domain/is-refund-overdue';
import type { RefundView } from '../domain/refund-view.type';
import {
  REFUND_REPOSITORY,
  type RefundRepository,
} from '../domain/ports/refund.repository.port';

/** An order's refunds, oldest first, each marked `overdue` when a card refund waits more than a day. */
@Injectable()
export class ListOrderRefundsUseCase {
  constructor(
    @Inject(REFUND_REPOSITORY)
    private readonly refunds: Pick<RefundRepository, 'listOf'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(orderId: string): Promise<RefundView[]> {
    const now = this.clock.now();
    return (await this.refunds.listOf(orderId)).map((refund) => ({
      ...refund,
      overdue: isRefundOverdue(refund, now),
    }));
  }
}
