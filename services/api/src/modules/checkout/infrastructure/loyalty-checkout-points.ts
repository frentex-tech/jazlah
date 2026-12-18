import { Injectable } from '@nestjs/common';
import type { Money } from '@common/money/money';
import {
  PricePointsRedemptionUseCase,
  RedeemOrderPointsUseCase,
} from '@modules/loyalty';
import type { CheckoutPoints } from '../domain/ports/checkout-points.port';

/** `CheckoutPoints` on the loyalty module's redemption use cases. */
@Injectable()
export class LoyaltyCheckoutPoints implements CheckoutPoints {
  constructor(
    private readonly pricePoints: PricePointsRedemptionUseCase,
    private readonly redeemPoints: RedeemOrderPointsUseCase,
  ) {}

  price(userId: string, points: number, items: Money): Promise<Money> {
    return this.pricePoints.execute(userId, points, items);
  }

  redeem(userId: string, orderId: string, points: number): Promise<void> {
    return this.redeemPoints.execute(userId, orderId, points);
  }
}
