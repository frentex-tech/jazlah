import type { ShipmentStatus } from './shipment-status.type';

/** Which shipments a list returns; `from` and `to` are the order's delivery day (a Riyadh day, `yyyy-MM-dd`), both included. */
export type ShipmentListFilter = Readonly<{
  vendorId?: string;
  orderId?: string;
  statuses?: readonly ShipmentStatus[];
  from?: string;
  to?: string;
}>;
