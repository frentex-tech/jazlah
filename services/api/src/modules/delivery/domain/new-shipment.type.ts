import type { ShipmentSnapshots } from './shipment-snapshots.type';
export type NewShipment = ShipmentSnapshots &
  Readonly<{
    orderId: string;
    vendorId: string;
    provider: string;
    codAmountHalalas: number;
    attempts: number;
  }>;
