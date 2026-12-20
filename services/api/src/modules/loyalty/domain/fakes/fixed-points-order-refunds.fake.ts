import type { OrderRefundShare } from '../order-refund-share.type';
import type { PointsOrderRefunds } from '../ports/points-order-refunds.port';

/** PointsOrderRefunds in memory (unit tests only): one share for every order, set by the test. */
export class FixedPointsOrderRefunds implements PointsOrderRefunds {
  constructor(
    public share: OrderRefundShare = { baseHalalas: 0, refundedHalalas: 0 },
  ) {}

  shareOf(): Promise<OrderRefundShare> {
    return Promise.resolve(this.share);
  }
}
