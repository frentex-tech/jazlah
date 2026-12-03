export const DELIVERY_AUDIT = {
  entity: 'shipment',
  assigned: 'delivery.shipment.assigned',
  changed: 'delivery.shipment.status-changed',
  settlementCreated: 'delivery.cod-settlement.created',
  settled: 'delivery.cod-settlement.settled',
  rescheduled: 'delivery.order.rescheduled',
} as const;
