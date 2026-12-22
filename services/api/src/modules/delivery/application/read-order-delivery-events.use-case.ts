import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  ORDER_AUDIT_TRAIL,
  type OrderAuditTrail,
  type OrderDeliveryEvents,
  type OrderTimelineEvent,
} from '@modules/orders';
import { DELIVERY_AUDIT } from '../domain/delivery-audit.constants';
import {
  SHIPMENT_REPOSITORY,
  type ShipmentRepository,
} from '../domain/ports/shipment.repository.port';

/** An order has a few shipments: one, plus one per reschedule or retry. */
const ALL_OF_ONE_ORDER = { cursor: null, limit: 100 } as const;

/**
 * The orders' `OrderDeliveryEvents`: each courier assigned to one of the order's shipments
 * (with the courier's name), and each reschedule with its new date and the admin who made
 * it, as audited (`delivery.order.rescheduled`, QA H-6; none without `ORDER_AUDIT_TRAIL`).
 */
@Injectable()
export class ReadOrderDeliveryEventsUseCase implements OrderDeliveryEvents {
  constructor(
    @Inject(SHIPMENT_REPOSITORY)
    private readonly shipments: Pick<ShipmentRepository, 'list'>,
    @Optional()
    @Inject(ORDER_AUDIT_TRAIL)
    private readonly audit?: OrderAuditTrail,
  ) {}

  async deliveryEventsOf(orderId: string): Promise<OrderTimelineEvent[]> {
    const [{ items }, reschedules] = await Promise.all([
      this.shipments.list({ orderId }, ALL_OF_ONE_ORDER),
      this.audit?.entriesOf(orderId, DELIVERY_AUDIT.rescheduled) ?? [],
    ]);
    return [
      ...reschedules.map((entry) => ({
        at: entry.at,
        kind: 'delivery_rescheduled' as const,
        detail:
          typeof entry.metadata?.toDate === 'string'
            ? entry.metadata.toDate
            : null,
        state: null,
        amount: null,
        actorId: entry.actorId,
      })),
      ...items.flatMap((shipment) =>
        shipment.history
          .filter((entry) => entry.toStatus === 'assigned')
          .map((entry) => ({
            at: entry.createdAt,
            kind: 'courier_assigned' as const,
            detail: shipment.courierName,
            state: null,
            amount: null,
            actorId: entry.actorId,
          })),
      ),
    ].sort((a, b) => a.at.getTime() - b.at.getTime());
  }
}
