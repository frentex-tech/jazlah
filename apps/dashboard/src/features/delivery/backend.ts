// Delivery operations (DLV-DSH-1) behind one interface: the API (DLV-API-1 `/v1/admin/shipments*` with the `delivery`
// permission, `/v1/admin/cod/*` with `finance`), or the in-memory mock with the same shapes.
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { Schemas } from '@/api/client';
import type { CodOutstanding, CodSettlement, SettlementInput, Shipment, ShipmentPage, ShipmentQuery, ShipmentStatus } from './types';

type R<T> = Promise<ApiResult<T>>;
export interface DeliveryBackend {
  /** Newest first, one page. */
  shipments(token: string, lang: string, query: ShipmentQuery): R<ShipmentPage>;
  /** An adjacent manual move; the order moves with it. */
  setStatus(token: string, lang: string, id: string, status: ShipmentStatus): R<Shipment>;
  /** «تعيين مندوب» on an active «created»/«assigned» shipment of a ready or failed order (QA U-6: the `delivery` area). */
  assign(token: string, lang: string, id: string, body: Schemas['AssignShipmentDto']): R<Shipment>;
  /** «إعادة جدولة» of a ready or failed delivery order to a new day (POST /v1/admin/orders/{id}/reschedule); answers its new shipment. */
  reschedule(token: string, lang: string, orderId: string, date: string, slotId?: string): R<Shipment>;
  /** Delivered cash not settled yet, pending batches included. */
  codOutstanding(token: string, lang: string): R<CodOutstanding>;
  /** A pending batch of one provider's delivered cash; the server works out the total. */
  createSettlement(token: string, lang: string, body: SettlementInput): R<CodSettlement>;
  /** The cash of a pending batch received. */
  settle(token: string, lang: string, id: string): R<CodSettlement>;
}

function apiBackend(): DeliveryBackend {
  const api = apiClient();
  const path = (id: string) => ({ path: { id } });
  return {
    shipments: (token, lang, query) => call(api.GET('/v1/admin/shipments', { params: { query }, headers: headers(token, lang) })),
    setStatus: (token, lang, id, status) => call(api.POST('/v1/admin/shipments/{id}/status', { params: path(id), body: { status }, headers: headers(token, lang) })),
    assign: (token, lang, id, body) => call(api.POST('/v1/admin/shipments/{id}/assign', { params: path(id), body, headers: headers(token, lang) })),
    reschedule: (token, lang, orderId, date, slotId) => call(api.POST('/v1/admin/orders/{id}/reschedule', { params: path(orderId), body: { date, ...(slotId && { slotId }) }, headers: headers(token, lang) })),
    codOutstanding: (token, lang) => call(api.GET('/v1/admin/cod/outstanding', { headers: headers(token, lang) })),
    createSettlement: (token, lang, body) => call(api.POST('/v1/admin/cod/settlements', { body, headers: headers(token, lang) })),
    settle: (token, lang, id) => call(api.POST('/v1/admin/cod/settlements/{id}/settle', { params: path(id), headers: headers(token, lang) })),
  };
}

export function deliveryBackend(): DeliveryBackend {
  return mockBackends()?.delivery ?? apiBackend();
}
