import { Inject, Injectable } from '@nestjs/common';
import type { OrderDeliveryEvents, OrderTimelineEvent } from '@modules/orders';
import {
  SHIPMENT_REPOSITORY,
  type ShipmentRepository,
} from '../domain/ports/shipment.repository.port';

/** An order has a few shipments: one, plus one per reschedule or retry. */
const ALL_OF_ONE_ORDER = { cursor: null, limit: 100 } as const;

/**
 * The orders' `OrderDeliveryEvents`: each courier assigned to one of the order's shipments
 * (with the courier's name), and each later shipment as a reschedule (by whoever
 * cancelled the one before it).
 */
@Injectable()
export class ReadOrderDeliveryEventsUseCase implements OrderDeliveryEvents {
  constructor(
    @Inject(SHIPMENT_REPOSITORY)
    private readonly shipments: Pick<ShipmentRepository, 'list'>,
  ) {}

  async deliveryEventsOf(orderId: string): Promise<OrderTimelineEvent[]> {
    const { items } = await this.shipments.list({ orderId }, ALL_OF_ONE_ORDER);
    const oldestFirst = [...items].sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    );
    return oldestFirst.flatMap((shipment, index): OrderTimelineEvent[] => {
      const before = oldestFirst[index - 1];
      const cancelled = before?.history.findLast(
        (entry) => entry.toStatus === 'cancelled',
      );
      return [
        ...(before === undefined
          ? []
          : [
              {
                at: shipment.createdAt,
                kind: 'delivery_rescheduled' as const,
                detail: null,
                state: null,
                amount: null,
                actorId: cancelled?.actorId ?? null,
              },
            ]),
        ...shipment.history
          .filter((entry) => entry.toStatus === 'assigned')
          .map((entry) => ({
            at: entry.createdAt,
            kind: 'courier_assigned' as const,
            detail: shipment.courierName,
            state: null,
            amount: null,
            actorId: entry.actorId,
          })),
      ];
    });
  }
}
