import { orderStatusForShipment } from './order-status-for-shipment';

describe('orderStatusForShipment', () => {
  it.each([
    ['created', null],
    ['assigned', null],
    ['picked_up', 'picked_up'],
    ['in_transit', 'out_for_delivery'],
    ['delivered', 'delivered'],
    ['failed', 'delivery_failed'],
    ['cancelled', null],
    ['returned', 'returned'],
  ] as const)('maps %s to %s', (shipmentStatus, orderStatus) => {
    expect(orderStatusForShipment(shipmentStatus)).toBe(orderStatus);
  });
});
