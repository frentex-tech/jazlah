import type { ShipmentStatus } from './shipment-status.type';
import type { ShipmentSnapshots } from './shipment-snapshots.type';
export type Shipment = ShipmentSnapshots &
  Readonly<{
    id: string;
    orderId: string;
    /** The order's number (`JZ-…`); the day (Riyadh, `yyyy-MM-dd`) and window (Riyadh `HH:mm`; null when the order has none) this shipment was made for. */
    orderNumber: string;
    deliveryDate: string;
    window: { start: string; end: string } | null;
    vendorId: string;
    provider: string;
    externalId: string | null;
    status: ShipmentStatus;
    active: boolean;
    courierName: string | null;
    courierPhone: string | null;
    trackingUrl: string | null;
    lastLocation: { latitude: number; longitude: number } | null;
    codAmountHalalas: number;
    attempts: number;
    dispatchStartedAt: Date | null;
    dispatchedAt: Date | null;
    createdAt: Date;
    history: readonly {
      fromStatus: ShipmentStatus | null;
      toStatus: ShipmentStatus;
      actorId: string | null;
      createdAt: Date;
    }[];
  }>;
