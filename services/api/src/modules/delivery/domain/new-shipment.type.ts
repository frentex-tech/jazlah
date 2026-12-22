import type { ShipmentSnapshots } from './shipment-snapshots.type';
export type NewShipment = ShipmentSnapshots &
  Readonly<{
    orderId: string;
    vendorId: string;
    provider: string;
    codAmountHalalas: number;
    attempts: number;
    /** The order's Riyadh day (`yyyy-MM-dd`) and window when this shipment is made. */
    deliveryDate: string;
    window: { start: string; end: string } | null;
  }>;
