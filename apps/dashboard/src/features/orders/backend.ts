import { watchOrders } from './socket-relay';
// Orders for the admin and vendor boards (ORD-DSH-1) behind one interface: the API through the generated client
// (ORD-API-3 `GET /v1/{vendor,admin}/orders`, `…/{id}`; ORD-API-2 `POST …/{id}/transition`), or the in-memory mock with
// the same shapes (DASHBOARD_API_MOCK=1). Until its task lands a route answers NOT_IMPLEMENTED: the page shows «قريبًا»
// from that answer. Admin cancel & refund is CAN-API-1's `POST /v1/admin/orders/{id}/cancel`; reschedule is
// `POST /v1/admin/orders/{id}/reschedule`.
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { BoardQuery, CancelBody, RefundBody, DayOption, ExportQuery, Order, OrderQuery, OrderStatus, OrderSummary, Page } from './types';

import type { Schemas } from '@/api/client';
import { addDays, riyadhToday } from '@/lib/date';
import type { OrderAction } from './types';

export type OrdersPanel = 'admin' | 'vendor';

export interface OrdersBackend {
  /** Vendors get their own orders only; `vendorId` filters the admin list. */
  list(token: string, lang: string, panel: OrdersPanel, query: OrderQuery): Promise<ApiResult<Page<OrderSummary>>>;
  get(token: string, lang: string, panel: OrdersPanel, id: string): Promise<ApiResult<Order>>;
  /** `to` is one of the order's `allowedTransitions`; a cancel needs its `note` (a COD reject's reason). */
  transition(token: string, lang: string, panel: OrdersPanel, id: string, body: { to: OrderStatus; note?: string; slaughteredAt?: string }): Promise<ApiResult<Order>>;
  action(token: string, lang: string, panel: OrdersPanel, id: string, action: OrderAction, body: { slaughteredAt?: string }): Promise<ApiResult<Order>>;
  saveFreshness(token: string, lang: string, panel: OrdersPanel, id: string, body: Schemas['PutFreshnessDto']): Promise<ApiResult<Schemas['FreshnessResponseDto']>>;
  /** Admin /admin/orders/board: the day's orders (Riyadh), of every store or one, a column per status. */
  board(token: string, lang: string, query: BoardQuery): Promise<ApiResult<Schemas['OrderBoardResponseDto']>>;
  /** Admin «تصدير»: the orders placed from `from` to `to` (at most 31 days), as CSV text to save. */
  exportCsv(token: string, lang: string, query: ExportQuery): Promise<ApiResult<Schemas['OrderExportResponseDto']>>;
  /**
   * Admin «تعيين مندوب» (manual delivery): records the courier on the order's open shipment (`GET /v1/admin/shipments
   * ?orderId=`, then `POST …/{id}/assign`). ORDER_SHIPMENT_REQUIRED when the order has no open shipment yet.
   */
  assignCourier(token: string, lang: string, orderId: string, courier: Schemas['AssignShipmentDto']): Promise<ApiResult<Schemas['ShipmentResponseDto']>>;
  /** Admin «إلغاء واسترجاع» (CAN-API-1): full or partial refund, to the card or the wallet. */
  cancel(token: string, lang: string, id: string, body: CancelBody): Promise<ApiResult<Order>>;
  /** Admin «ملاحظة داخلية» (ADM-DSH-2): up to 1000 characters, empty clears it; only admins see it. Audited by the API. */
  setInternalNote(token: string, lang: string, id: string, note: string): Promise<ApiResult<Order>>;
  /** Admin «استرداد» of a returned order (its held card payment); `key` is the attempt's Idempotency-Key. */
  refund(token: string, lang: string, id: string, key: string, body: RefundBody): Promise<ApiResult<Order>>;
  /** The days a reschedule may pick: the booking horizon after today, a full day of the store's capacity not offered. */
  rescheduleDays(token: string, lang: string, id: string): Promise<ApiResult<DayOption[]>>;
  /** «إعادة جدولة» (POST /v1/admin/orders/{id}/reschedule): a ready or failed delivery to a new day; answers the order read again. */
  reschedule(token: string, lang: string, id: string, date: string): Promise<ApiResult<Order>>;
  /**
   * Live order changes for the caller's session, pushed through the panel's server-side socket relay (ORD-API-3's
   * `/rt`); returns the unsubscribe. `onOrder` gets the order's summary (the relay re-reads it through this token);
   * `onChanged` gets the ids-only hint of a committed status change, or undefined on a reconnect: whatever the
   * screen shows, it re-reads through its own authorized routes — a hint is never the order itself.
   */
  watch?(token: string, panel: OrdersPanel, sinks: OrdersWatch): () => void;
}

export interface OrdersWatch {
  /** The mock pushes its full summary; the relay pushes what the board announces and tints. */
  onOrder: (o: Pick<OrderSummary, 'id' | 'number'>) => void;
  onChanged: (hint: OrderChangeHint | undefined) => void;
  /** Live delivery is down (the socket cannot connect): end the stream, so the board polls. */
  onUnavailable?: () => void;
}

/** A committed status change elsewhere: ids and the new status only, never an order object. */
export type OrderChangeHint = Readonly<{ orderId?: string; status?: OrderStatus }>;

function apiBackend(): OrdersBackend {
  const api = apiClient();
  const path = (id: string) => ({ path: { id } });
  const backend: OrdersBackend = {
    list: (token, lang, panel, query) =>
      panel === 'admin'
        ? call(api.GET('/v1/admin/orders', { params: { query }, headers: headers(token, lang) }))
        : call(api.GET('/v1/vendor/orders', { params: { query: { ...query, vendorId: undefined, refundPending: undefined } }, headers: headers(token, lang) })),
    get: (token, lang, panel, id) =>
      call(panel === 'admin' ? api.GET('/v1/admin/orders/{id}', { params: path(id), headers: headers(token, lang) }) : api.GET('/v1/vendor/orders/{id}', { params: path(id), headers: headers(token, lang) })),
    transition: (token, lang, panel, id, body) =>
      call(
        panel === 'admin'
          ? api.POST('/v1/admin/orders/{id}/transition', { params: path(id), body, headers: headers(token, lang) })
          : api.POST('/v1/vendor/orders/{id}/transition', { params: path(id), body, headers: headers(token, lang) }),
      ),
    async action(token, lang, panel, id, action, body) {
      const options = { params: path(id), headers: headers(token, lang) };
      if (action === 'start-preparing') {
        return call(api.POST(`/v1/${panel}/orders/{id}/start-preparing`, { ...options, body }));
      }
      return call(api.POST(`/v1/${panel}/orders/{id}/${action}`, options));
    },
    saveFreshness: (token, lang, panel, id, body) =>
      call(api.PUT(`/v1/${panel}/orders/{id}/freshness`, { params: path(id), headers: headers(token, lang), body })),
    board: (token, lang, query) => call(api.GET('/v1/admin/orders/board', { params: { query }, headers: headers(token, lang) })),
    cancel: (token, lang, id, body) => call(api.POST('/v1/admin/orders/{id}/cancel', { params: path(id), body, headers: headers(token, lang) })),
    async rescheduleDays(token, lang, id) {
      const order = await call(api.GET('/v1/admin/orders/{id}', { params: path(id), headers: headers(token, lang) }));
      if (!order.ok) return order;
      const today = riyadhToday();
      const window = order.data.window;
      // The store's days and what is booked. An admin without `vendors` cannot read them: every day of two weeks is
      // offered, and the API answers DAY_FULL / DAY_NOT_AVAILABLE for one it refuses.
      const cap = await call(api.GET('/v1/admin/vendors/{id}/capacity', { params: path(order.data.vendor.id), headers: headers(token, lang) }));
      if (!cap.ok) return { ok: true, data: Array.from({ length: 14 }, (_, i) => ({ date: addDays(today, i + 1), isAvailable: true, reason: null, window })) };
      return {
        ok: true,
        data: cap.data.days.filter((d) => d.date > today).map((d) => {
          const limit = d.ordersLimit ?? cap.data.ordersPerDay;
          const full = limit !== null && d.ordersBooked >= limit;
          return { date: d.date, isAvailable: !full, reason: full ? 'FULL' : null, window: full ? null : window };
        }),
      };
    },
    async reschedule(token, lang, id, date) {
      const moved = await call(api.POST('/v1/admin/orders/{id}/reschedule', { params: path(id), body: { date }, headers: headers(token, lang) }));
      return moved.ok ? call(api.GET('/v1/admin/orders/{id}', { params: path(id), headers: headers(token, lang) })) : moved;
    },
    setInternalNote: (token, lang, id, note) => call(api.PATCH('/v1/admin/orders/{id}/internal-note', { params: path(id), body: { note }, headers: headers(token, lang) })),
    refund: (token, lang, id, key, body) =>
      call(api.POST('/v1/admin/orders/{id}/refund', { params: { ...path(id), header: { 'Idempotency-Key': key } }, body, headers: headers(token, lang) })),
    // The CSV's headers and words in the dashboard's language (QA U-16).
    exportCsv: (token, lang, query) => call(api.GET('/v1/admin/orders/export', { params: { query: { ...query, lang: lang === 'en' ? 'en' : 'ar' } }, headers: headers(token, lang) })),
    async assignCourier(token, lang, orderId, body) {
      const list = await call(api.GET('/v1/admin/shipments', { params: { query: { orderId, limit: 50 } }, headers: headers(token, lang) }));
      if (!list.ok) return list;
      const open = list.data.items.find((s) => s.active);
      if (!open) return { ok: false, code: 'ORDER_SHIPMENT_REQUIRED', status: 409 };
      return call(api.POST('/v1/admin/shipments/{id}/assign', { params: path(open.id), body, headers: headers(token, lang) }));
    },
    watch: (token, panel, sinks) => watchOrders(backend, panel, token, sinks),
  };
  return backend;
}

export function ordersBackend(): OrdersBackend {
  return mockBackends()?.orders ?? apiBackend();
}

