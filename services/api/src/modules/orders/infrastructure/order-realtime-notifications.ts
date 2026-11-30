import { Inject, Injectable, Logger } from '@nestjs/common';
import { REALTIME } from '@infra/realtime/realtime.token';
import type { Realtime } from '@infra/realtime/realtime.port';
import { OnDomainEvent } from '@infra/event-bus/on-domain-event.decorator';
import { REALTIME_EVENTS } from '@infra/realtime/realtime.constants';
import { OrderPlacedEvent } from '../domain/events/order-placed.event';
import { OrderStatusChangedEvent } from '../domain/events/order-status-changed.event';

/**
 * The one path from a committed order change to its realtime notifications
 * (ORD-API-3): both use cases already publish their domain event inside the
 * transaction, so this runs only after the commit, and never inside the caller.
 *
 * Placement and status changes tell the store, admins and owning customer.
 * The payloads are ids and the new status only: a recipient re-reads the
 * order through its own authorized HTTP endpoint, so no address, phone, payment
 * detail or order object is ever broadcast. The rooms are the token-derived
 * conventions (`realtime-rooms.ts`), which is what keeps the recipients isolated:
 * only a vendor's own room, the admins' shared room and the customer's own room
 * hear about an order.
 */
@Injectable()
export class OrderRealtimeNotifications {
  private readonly logger = new Logger(OrderRealtimeNotifications.name);

  constructor(
    @Inject(REALTIME) private readonly realtime: Pick<Realtime, 'emitTo'>,
  ) {}

  @OnDomainEvent(OrderPlacedEvent)
  onOrderPlaced(event: OrderPlacedEvent): void {
    const payload = { orderId: event.orderId, vendorId: event.vendorId };
    this.realtime.emitTo(
      `vendor:${event.vendorId}`,
      REALTIME_EVENTS.orderCreated,
      payload,
    );
    this.realtime.emitTo('admin:orders', REALTIME_EVENTS.orderCreated, payload);
    this.realtime.emitTo(`user:${event.userId}`, REALTIME_EVENTS.orderUpdated, {
      orderId: event.orderId,
    });
  }

  @OnDomainEvent(OrderStatusChangedEvent)
  onOrderStatusChanged(event: OrderStatusChangedEvent): void {
    const payload = {
      orderId: event.orderId,
      status: event.to,
      at: event.at.toISOString(),
    };
    this.realtime.emitTo(
      `vendor:${event.vendorId}`,
      REALTIME_EVENTS.orderUpdated,
      payload,
    );
    this.realtime.emitTo('admin:orders', REALTIME_EVENTS.orderUpdated, payload);
    this.realtime.emitTo(
      `user:${event.userId}`,
      REALTIME_EVENTS.orderUpdated,
      payload,
    );
  }
}
