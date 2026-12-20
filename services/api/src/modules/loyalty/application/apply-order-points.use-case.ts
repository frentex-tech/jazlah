import { Inject, Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { balanceAfter } from '../domain/balance-after';
import type { OrderPointsEvent } from '../domain/order-points-event.type';
import { pointsForAmount } from '../domain/points-for-amount';
import { refundedPoints } from '../domain/refunded-points';
import {
  LOYALTY_FEATURE,
  type LoyaltyFeature,
} from '../domain/ports/loyalty-feature.port';
import {
  LOYALTY_SETTINGS,
  type LoyaltySettingsRepository,
} from '../domain/ports/loyalty-settings.repository.port';
import {
  ORDER_POINTS_FEED,
  type OrderPointsFeed,
} from '../domain/ports/order-points-feed.port';
import {
  POINTS_ORDER_REFUNDS,
  type PointsOrderRefunds,
} from '../domain/ports/points-order-refunds.port';
import {
  POINTS_LEDGER,
  type PointsLedgerRepository,
} from '../domain/ports/points-ledger.repository.port';

/**
 * Applies one order event from the feed, in one transaction with marking it applied
 * (FR-LOY-01):
 * - delivered or collected: earns `pointsPerRiyal` per riyal of the items after
 *   discounts, once per order (`earn:<orderId>`), only while the `loyalty` flag is on;
 *   the points expire `expiryDays` after today (Riyadh).
 * - cancelled or returned: gives back the points redeemed on it, once
 *   (`reversal:redeem:<orderId>`, expiring as newly earned points do), then takes back
 *   what it earned and is not yet taken back, once (`reversal:earn:<orderId>`); whatever
 *   the flag.
 * - refunded (a refund of it succeeded, to the card or the wallet): takes back the share
 *   of what it earned that its refunds so far reach (`refundedPoints`), less what is
 *   already taken back, once per refund (`reversal:refund:<refundId>`); whatever the flag.
 *   Points redeemed on it stay spent.
 *
 * shortcut: a reversal takes at most the current balance (points already spent stay
 * spent, though a later refund of the order takes the shortfall again); if fraud shows
 * up, record the shortfall and net it against later earnings.
 */
@Injectable()
export class ApplyOrderPointsUseCase {
  constructor(
    @Inject(POINTS_LEDGER) private readonly ledger: PointsLedgerRepository,
    @Inject(LOYALTY_SETTINGS)
    private readonly settings: LoyaltySettingsRepository,
    @Inject(LOYALTY_FEATURE) private readonly feature: LoyaltyFeature,
    @Inject(ORDER_POINTS_FEED) private readonly feed: OrderPointsFeed,
    @Inject(POINTS_ORDER_REFUNDS) private readonly refunds: PointsOrderRefunds,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(event: OrderPointsEvent): Promise<void> {
    const enabled = await this.feature.isEnabled();
    await this.transactions.run(async () => {
      if (event.status === 'refunded') {
        await this.takeBackRefunded(event);
      } else if (event.status === 'delivered' || event.status === 'collected') {
        if (enabled) await this.earn(event);
      } else {
        await this.reverse(event);
      }
      await this.feed.complete(event.id);
    });
  }

  private async earn(
    event: Extract<OrderPointsEvent, { baseHalalas: number }>,
  ): Promise<void> {
    const key = `earn:${event.orderId}`;
    const { pointsPerRiyal } = await this.settings.get();
    const points = pointsForAmount(Money.of(event.baseHalalas), pointsPerRiyal);
    if (points <= 0) return;
    const balance = await this.ledger.lockAccount(event.userId);
    if ((await this.ledger.findByKey(key)) !== null) return;
    await this.ledger.append(
      {
        userId: event.userId,
        type: 'earn',
        points,
        orderId: event.orderId,
        note: null,
        expiresAt: await this.creditExpiry(),
        idempotencyKey: key,
      },
      balanceAfter(balance, points),
    );
  }

  private async reverse(event: OrderPointsEvent): Promise<void> {
    const balance = await this.giveBackRedeemed(
      event,
      await this.ledger.lockAccount(event.userId),
    );
    const earned = await this.ledger.findByKey(`earn:${event.orderId}`);
    if (earned === null) return;
    await this.takeBack(
      event,
      `reversal:earn:${event.orderId}`,
      earned.points,
      balance,
    );
  }

  private async takeBackRefunded(
    event: Extract<OrderPointsEvent, { status: 'refunded' }>,
  ): Promise<void> {
    const balance = await this.ledger.lockAccount(event.userId);
    const earned = await this.ledger.findByKey(`earn:${event.orderId}`);
    if (earned === null) return;
    const share = await this.refunds.shareOf(event.orderId);
    await this.takeBack(
      event,
      `reversal:refund:${event.refundId}`,
      refundedPoints(earned.points, share),
      balance,
    );
  }

  /** Takes back what is left of `due` (points of the order's earning) once per `key`, at most the balance. */
  private async takeBack(
    event: OrderPointsEvent,
    key: string,
    due: number,
    balance: number,
  ): Promise<void> {
    if ((await this.ledger.findByKey(key)) !== null) return;
    const left = due - (await this.ledger.earnTakenBack(event.orderId));
    const taken = Math.min(left, balance);
    if (taken <= 0) return;
    await this.ledger.append(
      {
        userId: event.userId,
        type: 'reversal',
        points: -taken,
        orderId: event.orderId,
        note: null,
        expiresAt: null,
        idempotencyKey: key,
      },
      balanceAfter(balance, -taken),
    );
  }

  /** Credits back the points redeemed on the order; the balance after. */
  private async giveBackRedeemed(
    event: OrderPointsEvent,
    balance: number,
  ): Promise<number> {
    const key = `reversal:redeem:${event.orderId}`;
    const redeemed = await this.ledger.findByKey(`redeem:${event.orderId}`);
    if (redeemed === null || (await this.ledger.findByKey(key)) !== null) {
      return balance;
    }
    const after = balanceAfter(balance, -redeemed.points);
    await this.ledger.append(
      {
        userId: event.userId,
        type: 'reversal',
        points: -redeemed.points,
        orderId: event.orderId,
        note: null,
        expiresAt: await this.creditExpiry(),
        idempotencyKey: key,
      },
      after,
    );
    return after;
  }

  /** When points added now expire: `expiryDays` after today (Riyadh). */
  private async creditExpiry(): Promise<Date> {
    const { expiryDays } = await this.settings.get();
    return RiyadhCalendar.startOf(
      RiyadhCalendar.addDays(
        RiyadhCalendar.dateOf(this.clock.now()),
        expiryDays,
      ),
    );
  }
}
