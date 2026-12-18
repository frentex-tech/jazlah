import { Inject, Injectable } from '@nestjs/common';
import { balanceAfter } from '../domain/balance-after';
import {
  POINTS_LEDGER,
  type PointsLedgerRepository,
} from '../domain/ports/points-ledger.repository.port';

/**
 * Records `points` redeemed on an order (`redeem:<orderId>`, once), after
 * `PricePointsRedemptionUseCase` priced them in the same transaction; POINTS_INSUFFICIENT
 * beyond the balance. A cancelled or returned order gives them back
 * (`ApplyOrderPointsUseCase`). Call inside the transaction that makes the order.
 */
@Injectable()
export class RedeemOrderPointsUseCase {
  constructor(
    @Inject(POINTS_LEDGER) private readonly ledger: PointsLedgerRepository,
  ) {}

  async execute(
    userId: string,
    orderId: string,
    points: number,
  ): Promise<void> {
    const key = `redeem:${orderId}`;
    const balance = await this.ledger.lockAccount(userId);
    if ((await this.ledger.findByKey(key)) !== null) return;
    await this.ledger.append(
      {
        userId,
        type: 'redeem',
        points: -points,
        orderId,
        note: null,
        expiresAt: null,
        idempotencyKey: key,
      },
      balanceAfter(balance, -points),
    );
  }
}
