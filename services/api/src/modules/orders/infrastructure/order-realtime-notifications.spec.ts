import type { Realtime } from '@infra/realtime/realtime.port';
import { OrderPlacedEvent } from '../domain/events/order-placed.event';
import { OrderStatusChangedEvent } from '../domain/events/order-status-changed.event';
import { OrderRealtimeNotifications } from './order-realtime-notifications';

/** Records every notification as one line. */
function realtime(): { calls: string[]; port: Pick<Realtime, 'emitTo'> } {
  const calls: string[] = [];
  return {
    calls,
    port: {
      emitTo(room: string, event: string, payload: object): void {
        calls.push(`${event} → ${room} ${JSON.stringify(payload)}`);
      },
    },
  };
}

/** One order, two stores, so the rooms stay clearly apart. */
const PLACED = new OrderPlacedEvent('order-1', 'vendor-1', 'user-1');

const CHANGED = new OrderStatusChangedEvent(
  'order-1',
  'vendor-1',
  'user-1',
  'new',
  'confirmed',
  'admin',
  new Date('2026-11-30T12:00:00.000Z'),
  'carcass',
);

describe('the order realtime notifications', () => {
  it('tells the store and the admins about a placed order, ids only', () => {
    const { calls, port } = realtime();
    new OrderRealtimeNotifications(port).onOrderPlaced(PLACED);
    expect(calls).toEqual([
      'order.created → vendor:vendor-1 {"orderId":"order-1","vendorId":"vendor-1"}',
      'order.created → admin:orders {"orderId":"order-1","vendorId":"vendor-1"}',
      'order.updated → user:user-1 {"orderId":"order-1"}',
    ]);
  });

  it('tells the store, the admins and the customer about a status change', () => {
    const { calls, port } = realtime();
    new OrderRealtimeNotifications(port).onOrderStatusChanged(CHANGED);
    expect(calls).toEqual([
      'order.updated → vendor:vendor-1 {"orderId":"order-1","status":"confirmed","at":"2026-11-30T12:00:00.000Z"}',
      'order.updated → admin:orders {"orderId":"order-1","status":"confirmed","at":"2026-11-30T12:00:00.000Z"}',
      'order.updated → user:user-1 {"orderId":"order-1","status":"confirmed","at":"2026-11-30T12:00:00.000Z"}',
    ]);
  });

  it('never names the customer in what the staff rooms hear: the user room alone carries the id', () => {
    const { calls, port } = realtime();
    new OrderRealtimeNotifications(port).onOrderStatusChanged(CHANGED);
    const staffHear = calls.filter((line) => !line.includes('user:user-1'));
    expect(staffHear).toHaveLength(2);
    for (const line of staffHear) {
      expect(line).not.toContain('"userId"');
    }
  });
});
