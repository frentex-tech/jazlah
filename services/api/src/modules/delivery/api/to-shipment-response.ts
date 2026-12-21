import type { Shipment } from '../domain/shipment.type';
import type { ShipmentResponseDto } from './dto/shipment-response.dto';
/** Deliberate allowlist: provider raw payloads and dispatch state never leave the API. */
export function toShipmentResponse(row: Shipment): ShipmentResponseDto {
  return {
    id: row.id,
    orderId: row.orderId,
    orderNumber: row.orderNumber,
    deliveryDate: row.deliveryDate,
    window: row.window,
    vendorId: row.vendorId,
    provider: row.provider,
    externalId: row.externalId,
    status: row.status,
    active: row.active,
    courierName: row.courierName,
    courierPhone: row.courierPhone,
    trackingUrl: row.trackingUrl,
    codAmountHalalas: row.codAmountHalalas,
    attempts: row.attempts,
    createdAt: row.createdAt,
    history: row.history,
  };
}
