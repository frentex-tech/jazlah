import type { ShipmentStatus } from './shipment-status.type';
/** Values are checked against the orders public use case at its call site. */
export function orderStatusForShipment(
  status: ShipmentStatus,
):
  | 'picked_up'
  | 'out_for_delivery'
  | 'delivered'
  | 'delivery_failed'
  | 'returned'
  | null {
  switch (status) {
    case 'picked_up':
      return 'picked_up';
    case 'in_transit':
      return 'out_for_delivery';
    case 'delivered':
      return 'delivered';
    case 'failed':
      return 'delivery_failed';
    case 'returned':
      return 'returned';
    default:
      return null;
  }
}
