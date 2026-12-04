import type { ShipmentStatus } from './shipment-status.type';
/** Mirror a committed order fact; generic order moves do not invent a courier assignment. */
export function shipmentStatusForOrder(status: string): ShipmentStatus | null {
  switch (status) {
    case 'picked_up':
      return 'picked_up';
    case 'out_for_delivery':
      return 'in_transit';
    case 'delivered':
      return 'delivered';
    case 'delivery_failed':
      return 'failed';
    case 'returned':
      return 'returned';
    default:
      return null;
  }
}
