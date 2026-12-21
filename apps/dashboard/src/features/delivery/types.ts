// Delivery operations (DLV-DSH-1): shipments and cash on delivery, as the generated client types them (DLV-API-1).
// Plain TS: the unit tests run under plain node.
import type { Schemas } from '../../api/client.ts';
import type { paths } from '../../api/schema';

export type Shipment = Schemas['ShipmentResponseDto'];
export type ShipmentPage = Schemas['ShipmentPageResponseDto'];
export type ShipmentStatus = Schemas['ShipmentStatus'];
export type CodOutstanding = Schemas['CodOutstandingResponseDto'];
export type CodItem = Schemas['CodOutstandingItemResponseDto'];
export type CodSettlement = Schemas['CodSettlementResponseDto'];
export type SettlementInput = Schemas['CreateCodSettlementDto'];
export type ShipmentQuery = NonNullable<paths['/v1/admin/shipments']['get']['parameters']['query']>;

export const SHIPMENT_STATUSES = ['created', 'assigned', 'picked_up', 'in_transit', 'delivered', 'failed', 'cancelled', 'returned'] as const satisfies readonly ShipmentStatus[];

/**
 * The manual moves the page offers, as the API's shipment state machine allows them for an admin. «assigned» is set by
 * assigning a courier (the order's «المندوب» card), and cancelling goes through the order's «إلغاء واسترجاع» (refund).
 */
export const NEXT: Record<ShipmentStatus, ShipmentStatus[]> = {
  created: [], assigned: ['picked_up'], picked_up: ['in_transit'], in_transit: ['delivered', 'failed'], failed: ['in_transit', 'returned'],
  delivered: [], cancelled: [], returned: [],
};

/** The pending batches among the outstanding cash: each batch with its shipments' total. */
export function pendingBatches(items: CodItem[]) {
  const by = new Map<string, number>();
  for (const i of items) if (i.settlementId) by.set(i.settlementId, (by.get(i.settlementId) ?? 0) + i.amountHalalas);
  return [...by].map(([id, totalHalalas]) => ({ id, totalHalalas }));
}

/** A short reference for an id the API gives no number for: its last 8 characters, upper-case. */
export const shortRef = (id: string) => id.slice(-8).toUpperCase();
