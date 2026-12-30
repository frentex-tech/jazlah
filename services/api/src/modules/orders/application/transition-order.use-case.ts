import { Inject, Injectable, Optional, forwardRef } from '@nestjs/common';
import {
  ORDER_COOKING_EFFECT,
  type OrderCookingEffect,
} from '../domain/ports/order-cooking-effect.port';
import {
  ORDER_TRANSITION_EFFECT,
  type OrderTransitionEffect,
} from '../domain/ports/order-transition-effect.port';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { EventPublisher } from '@infra/event-bus/event-publisher';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { CapacityService } from '@modules/scheduling';
import { OrderStatusChangedEvent } from '../domain/events/order-status-changed.event';
import type { Order } from '../domain/order.type';
import type { OrderStatus } from '../domain/order-status.type';
import type { OrderTransitionActor } from '../domain/order-transition-actor.type';
import { slaughterTimeFor } from '../domain/slaughter-time-for';
import { ORDER_AUDIT } from '../domain/order-audit-actions.constants';
import { orderTransitionRuleFor } from '../domain/order-state-machine';
import { isOrderCovered } from '../domain/is-order-covered';
import { ReadCardPaidUseCase } from './read-card-paid.use-case';
import { SyncRefundPendingUseCase } from './sync-refund-pending.use-case';
import { RestoreOrderWalletPartUseCase } from './restore-order-wallet-part.use-case';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';

/**
 * Moves an order under its row lock. Capacity release, the status update, and its one
 * history row share a transaction; the status event is published inside that
 * transaction and delivered only after the commit. Cancelling without a refund (a store
 * or admin rejecting the order, expiry, a failed payment) and a return give back what the
 * order holds from the wallet, once (`RestoreOrderWalletPartUseCase`); cancelling with a
 * refund (`CancelOrderUseCase`) refunds the wallet part instead. A captured card payment
 * of a returned order is refunded by an admin (`RefundReturnedOrderUseCase`). The order's
 * cooking job follows the move (`ORDER_COOKING_EFFECT`, KIT-API-2).
 *
 * An occasion order (contract §6.3, §6.4) holds no vendor capacity, so it releases none;
 * and it enters `preparing` only once covered: wallet part held + its captured payments +
 * its cash part (`codPart`, due at delivery) ≥ total, else OCCASION_BALANCE_UNPAID
 * (`details.orderId`). Ordinary orders never meet either rule.
 */
@Injectable()
export class TransitionOrderUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orders: Pick<
      OrderRepository,
      'lockForWrite' | 'transition'
    >,
    // Through forwardRef for the same reason as the module import (DECISIONS.md,
    // ORD-API-2): the file imports are circular, and the decorator must not capture a
    // half-evaluated CapacityService.
    @Inject(forwardRef(() => CapacityService))
    private readonly capacity: Pick<CapacityService, 'release'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(EventPublisher)
    private readonly events: Pick<EventPublisher, 'publish'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(RestoreOrderWalletPartUseCase)
    private readonly restoreWallet: Pick<
      RestoreOrderWalletPartUseCase,
      'execute'
    >,
    @Optional()
    @Inject(ORDER_TRANSITION_EFFECT)
    private readonly effects?: OrderTransitionEffect,
    @Optional()
    @Inject(SyncRefundPendingUseCase)
    private readonly refundPending?: Pick<SyncRefundPendingUseCase, 'execute'>,
    @Optional()
    @Inject(ReadCardPaidUseCase)
    private readonly cardPaid?: Pick<ReadCardPaidUseCase, 'execute'>,
    @Optional()
    @Inject(ORDER_COOKING_EFFECT)
    private readonly cooking?: OrderCookingEffect,
  ) {}

  execute(
    orderId: string,
    to: OrderStatus,
    actor: OrderTransitionActor,
    note: string | null = null,
    slaughteredAt?: Date,
    /** Cancelling with a refund (`CancelOrderUseCase`), which may use the `refunding` rules. */
    refunding = false,
  ): Promise<Order> {
    return this.transactions.run(async () => {
      const order = await this.orders.lockForWrite(
        orderId,
        actor.type === 'vendor' ? actor.vendorId : undefined,
      );
      if (order === null) {
        throw new AppError(ErrorCode.NOT_FOUND);
      }
      const rule = orderTransitionRuleFor(
        order.status,
        to,
        order.fulfilment,
        actor.type,
        refunding,
      );
      if (
        rule === null ||
        // Only COD, a wallet-paid order and one with nothing to pay (an animal's deposit and
        // credit cover it) sit in `new`; the system confirms the last two at placement.
        (order.status === 'new' &&
          to === 'confirmed' &&
          order.paymentMethod !== 'cod' &&
          !(
            actor.type === 'system' &&
            (order.paymentMethod === 'wallet' ||
              order.total.equals(Money.zero()))
          ))
      ) {
        throw new AppError(ErrorCode.ORDER_TRANSITION_NOT_ALLOWED, {
          details: { from: order.status, to },
        });
      }
      if (
        to === 'cancelled' &&
        actor.type !== 'system' &&
        (note === null || note.trim().length === 0)
      ) {
        throw new AppError(ErrorCode.VALIDATION_FAILED, {
          details: [{ field: 'note', constraints: ['isNotEmpty'] }],
        });
      }

      if (to === 'preparing' && order.orderType === 'occasion') {
        const cardPaid =
          (await this.cardPaid?.execute(order.id)) ?? Money.zero();
        if (!isOrderCovered(order, cardPaid)) {
          throw new AppError(ErrorCode.OCCASION_BALANCE_UNPAID, {
            details: { orderId: order.id },
          });
        }
      }

      const slaughterTime = slaughterTimeFor(
        order,
        to,
        slaughteredAt,
        this.clock.now(),
      );
      const at = this.nextTimestamp(order);
      // An Adha order gives back its slot instead of the day (CapacityService, #131); an occasion order holds none.
      if (rule.releaseCapacity && order.orderType !== 'occasion') {
        await this.capacity.release({
          vendorId: order.vendorId,
          date: order.fulfilmentDate,
          carcasses: order.carcasses,
          ...(order.adhaSlotId === null
            ? {}
            : { adhaSlotId: order.adhaSlotId }),
        });
      }
      if ((to === 'cancelled' && !refunding) || to === 'returned') {
        await this.restoreWallet.execute(order.id);
      }
      const updated = await this.orders.transition({
        orderId: order.id,
        from: order.status,
        to,
        actorType: actor.type,
        actorId: actor.id,
        note,
        at,
        slaughteredAt: slaughterTime,
      });
      if (actor.type === 'admin' || actor.type === 'vendor') {
        await this.audit.write({
          actorId: actor.id,
          ...ORDER_AUDIT.statusTransitioned,
          entityId: order.id,
          metadata: { from: order.status, to },
        });
      }
      // Before delivery's effect: the shipment of a cooking order leaves from the job's kitchen.
      await this.cooking?.apply(updated, actor.type);
      await this.effects?.apply(updated);
      // A cancel or return may leave money to refund (the refund itself syncs again).
      if (to === 'cancelled' || to === 'returned') {
        await this.refundPending?.execute(updated.id);
      }
      this.events.publish(
        OrderStatusChangedEvent,
        new OrderStatusChangedEvent(
          updated.id,
          updated.vendorId,
          updated.userId,
          order.status,
          updated.status,
          actor.type,
          at,
          updated.orderType,
        ),
      );
      return updated;
    });
  }

  /**
   * Keep history order stable when two transitions share a millisecond (notably the
   * system auto-confirmation inside placement), while reusing one timestamp for the
   * update, its history row, and its event.
   */
  private nextTimestamp(order: Order): Date {
    const now = this.clock.now();
    const last = order.history.at(-1);
    if (last !== undefined && now.getTime() <= last.at.getTime()) {
      return new Date(last.at.getTime() + 1);
    }
    return now;
  }
}
