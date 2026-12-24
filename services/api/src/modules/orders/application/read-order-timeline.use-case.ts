import { Inject, Injectable, Optional } from '@nestjs/common';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import type { OrderRefund } from '../domain/order-refund.type';
import type { OrderTimelineEntry } from '../domain/order-timeline-entry.type';
import type { OrderTimelineEvent } from '../domain/order-timeline-event.type';
import type { Order } from '../domain/order.type';
import {
  ORDER_ACTOR_NAMES,
  type OrderActorNames,
} from '../domain/ports/order-actor-names.port';
import {
  ORDER_COOKING_EVENTS,
  type OrderCookingEvents,
} from '../domain/ports/order-cooking-events.port';
import {
  ORDER_COMPLAINT_EVENTS,
  type OrderComplaintEvents,
} from '../domain/ports/order-complaint-events.port';
import {
  ORDER_DELIVERY_EVENTS,
  type OrderDeliveryEvents,
} from '../domain/ports/order-delivery-events.port';
import {
  ORDER_WALLET_EVENTS,
  type OrderWalletEvents,
} from '../domain/ports/order-wallet-events.port';

/**
 * The admin order detail's timeline (ADM-DSH-2), oldest first: its status moves, its
 * payments captured or failed (and a late capture's automatic refund), its wallet part
 * taken and given back, its refunds (with the admin who made one), its deliveries
 * (courier assigned, rescheduled to a date), its complaints (opened, resolved,
 * rejected) and its cooking job (a kitchen assigned, the meat sent, the kitchen's steps). Staff are named through
 * `ORDER_ACTOR_NAMES`; the customer and the store by the order's own names. A module not
 * bound (a test app without it) adds nothing.
 */
@Injectable()
export class ReadOrderTimelineUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<PaymentRepository, 'orderEvents'>,
    @Optional()
    @Inject(ORDER_DELIVERY_EVENTS)
    private readonly deliveries?: OrderDeliveryEvents,
    @Optional()
    @Inject(ORDER_COMPLAINT_EVENTS)
    private readonly complaints?: OrderComplaintEvents,
    @Optional()
    @Inject(ORDER_ACTOR_NAMES)
    private readonly names?: OrderActorNames,
    @Optional()
    @Inject(ORDER_WALLET_EVENTS)
    private readonly wallet?: OrderWalletEvents,
    @Optional()
    @Inject(ORDER_COOKING_EVENTS)
    private readonly cooking?: OrderCookingEvents,
  ) {}

  async execute(
    order: Order,
    refunds: readonly OrderRefund[],
  ): Promise<OrderTimelineEntry[]> {
    const [payments, wallet, deliveries, complaints, cooking] =
      await Promise.all([
        this.payments.orderEvents(order.id),
        this.wallet?.walletEventsOf(order.id) ?? [],
        this.deliveries?.deliveryEventsOf(order.id) ?? [],
        this.complaints?.complaintEventsOf(order.id) ?? [],
        this.cooking?.cookingEventsOf(order.id) ?? [],
      ]);
    // The occasion part of each payment, for its card refunds' lines.
    const parts = new Map(
      payments.flatMap((payment) =>
        payment.paymentId === undefined || payment.occasionPart === undefined
          ? []
          : [[payment.paymentId, payment.occasionPart] as const],
      ),
    );
    const statusNames = new Map<string, string | null>();
    const events: OrderTimelineEvent[] = [
      ...order.history.map((entry) => {
        if (entry.actorId !== null) {
          statusNames.set(
            entry.actorId,
            entry.actorType === 'customer'
              ? order.customer.name
              : entry.actorType === 'vendor'
                ? order.vendor.name.ar
                : null,
          );
        }
        return {
          at: entry.at,
          kind: 'status_changed' as const,
          detail: entry.to,
          state: null,
          amount: null,
          actorId: entry.actorId,
        };
      }),
      ...payments.map((payment) => {
        const part =
          payment.occasionPart === undefined
            ? {}
            : { occasionPart: payment.occasionPart };
        return payment.kind === 'refunded'
          ? // The late-capture auto refund: back to the card, done, no admin behind it.
            {
              at: payment.at,
              kind: 'refund_created' as const,
              detail: 'original',
              state: 'succeeded',
              amount: payment.amount,
              actorId: null,
              ...part,
            }
          : {
              at: payment.at,
              kind:
                payment.kind === 'captured'
                  ? ('payment_captured' as const)
                  : ('payment_failed' as const),
              detail: payment.method,
              state: null,
              amount: payment.amount,
              actorId: null,
              ...part,
            };
      }),
      ...refunds.map((refund) => {
        const part =
          refund.paymentId == null ? undefined : parts.get(refund.paymentId);
        return {
          at: refund.createdAt,
          kind: 'refund_created' as const,
          detail: refund.destination,
          state: refund.status,
          amount: refund.amount,
          actorId: refund.actorId,
          ...(part === undefined ? {} : { occasionPart: part }),
        };
      }),
      ...wallet,
      ...deliveries,
      ...complaints,
      ...cooking,
    ];
    const ids = events.flatMap(({ actorId }) =>
      actorId === null ? [] : [actorId],
    );
    const staff =
      this.names === undefined || ids.length === 0
        ? new Map<string, string>()
        : await this.names.namesOf(ids);
    return events
      .map((event) => ({
        ...event,
        actorName:
          event.actorName ??
          (event.actorId === null
            ? null
            : (statusNames.get(event.actorId) ??
              staff.get(event.actorId) ??
              null)),
      }))
      .sort((a, b) => a.at.getTime() - b.at.getTime());
  }
}
