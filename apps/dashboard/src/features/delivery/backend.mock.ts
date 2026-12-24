// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. The shipments are
// the delivery orders of the orders mock from «جاهز» on (a move here moves the order, as the API does); the outstanding
// cash is their delivered cash on delivery. An admin access token ending in «-limited» is PERMISSION_DENIED.
import { mockOrderStore, mockOrders } from '@/features/orders/backend.mock';
import type { OrderStatus } from '@/features/orders/types';
import type { ApiResult } from '@/lib/auth/panel-session';
import type { DeliveryBackend } from './backend';
import { NEXT, type CodSettlement, type Shipment, type ShipmentStatus } from './types';

const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const notFound = { ok: false, code: 'NOT_FOUND', status: 404 } as const;
const limited = (token: string) => token.endsWith('-limited');
const ok = <T,>(data: T): ApiResult<T> => ({ ok: true, data });

const FROM_ORDER: Partial<Record<OrderStatus, ShipmentStatus>> = {
  ready: 'created', picked_up: 'picked_up', out_for_delivery: 'in_transit', delivery_failed: 'failed', delivered: 'delivered', returned: 'returned',
};
const TO_ORDER: Partial<Record<ShipmentStatus, OrderStatus>> = { picked_up: 'picked_up', in_transit: 'out_for_delivery', delivered: 'delivered', failed: 'delivery_failed', returned: 'returned' };

type State = { settlements: Map<string, CodSettlement>; retries: Map<string, { name: string; phone: string } | null> };
const g = globalThis as { __delivery?: State };
const state = (g.__delivery ??= { settlements: new Map(), retries: new Map() });

type Order = ReturnType<typeof mockOrderStore.orders>[number];
const idOf = (o: Order) => `5a1e0000-0000-4000-8000-${o.number.replace(/\D/g, '').padStart(12, '0').slice(-12)}`;
function shipmentOf(o: Order): Shipment | null {
  // A failed delivery rescheduled: the order stays «تعذّر التسليم» and a new shipment waits for its courier (as the API).
  const retry = o.status === 'delivery_failed' && state.retries.has(o.id);
  const base = o.fulfilment === 'delivery' ? (retry ? 'created' : FROM_ORDER[o.status]) : undefined;
  if (!base) return null;
  const courier = retry ? state.retries.get(o.id) : mockOrderStore.courier(o);
  const status = base === 'created' && courier ? 'assigned' : base;
  return {
    id: idOf(o), orderId: o.id, orderNumber: o.number, deliveryDate: o.fulfilmentDate, window: o.window, vendorId: o.vendor.id, provider: 'manual', externalId: null, status, active: !['delivered', 'returned', 'cancelled'].includes(status),
    courierName: courier?.name ?? null, courierPhone: courier?.phone ?? null, trackingUrl: null, codAmountHalalas: o.paymentMethod === 'cod' ? o.totalHalalas : 0,
    attempts: retry ? 2 : 1, createdAt: o.createdAt, history: [],
  };
}
const shipments = () => mockOrderStore.orders().flatMap((o) => { const s = shipmentOf(o); return s ? [{ o, s }] : []; });

const batchOf = (shipmentId: string) => [...state.settlements.values()].find((b) => b.shipmentIds.includes(shipmentId));
const outstanding = () => shipments().filter(({ s }) => s.status === 'delivered' && s.codAmountHalalas > 0 && batchOf(s.id)?.status !== 'settled');

export const mockDelivery: DeliveryBackend = {
  async shipments(token, _l, query) {
    if (limited(token)) return denied;
    const only = query.status?.split(',');
    const inDays = ({ o }: { o: Order }) => (!query.from || o.fulfilmentDate >= query.from) && (!query.to || o.fulfilmentDate <= query.to);
    return ok({ items: shipments().filter(inDays).map((x) => x.s).filter((s) => !only || only.includes(s.status)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), nextCursor: null });
  },
  async setStatus(token, _l, id, status) {
    if (limited(token)) return denied;
    const x = shipments().find(({ s }) => s.id === id);
    if (!x) return notFound;
    if (x.s.status === status) return ok(x.s);
    if (!NEXT[x.s.status].includes(status)) return { ok: false, code: 'CONFLICT', status: 409, details: { from: x.s.status, to: status } };
    state.retries.delete(x.o.id); // the retry is under way: the order follows its shipment again
    mockOrderStore.move(x.o, TO_ORDER[status]!);
    return ok(shipmentOf(x.o)!);
  },
  async assign(token, _l, id, { courierName, courierPhone }) {
    if (limited(token)) return denied;
    const x = shipments().find(({ s }) => s.id === id);
    if (!x) return notFound;
    if (!['created', 'assigned'].includes(x.s.status)) return { ok: false, code: 'CONFLICT', status: 409 };
    if (state.retries.has(x.o.id)) state.retries.set(x.o.id, { name: courierName, phone: courierPhone });
    x.o.courier = { name: courierName, phone: courierPhone };
    return ok(shipmentOf(x.o)!);
  },
  async reschedule(token, l, orderId, date, slotId) {
    const r = await mockOrders.reschedule(token, l, orderId, date, slotId); // the orders mock's rules, then the order's shipment
    if (!r.ok) return r;
    if (r.data.status === 'delivery_failed') state.retries.set(orderId, null);
    const x = shipments().find(({ o }) => o.id === orderId);
    return x ? ok(x.s) : notFound;
  },
  async codOutstanding(token) {
    if (limited(token) || token.endsWith('-delivery')) return denied; // the cash needs `finance`
    const items = outstanding().map(({ o, s }) => ({ shipmentId: s.id, orderId: o.id, provider: s.provider, amountHalalas: s.codAmountHalalas, settlementId: batchOf(s.id)?.id ?? null }));
    return ok({ totalHalalas: items.reduce((n, i) => n + i.amountHalalas, 0), items });
  },
  async createSettlement(token, _l, body) {
    if (limited(token)) return denied;
    const open = new Map(outstanding().map(({ s }) => [s.id, s]));
    const picked = body.shipmentIds.map((id) => open.get(id));
    if (picked.some((s) => !s || batchOf(s.id) || s.provider !== body.provider)) return { ok: false, code: 'CONFLICT', status: 409 };
    if ([...state.settlements.values()].some((b) => b.reference === body.reference)) return { ok: false, code: 'CONFLICT', status: 409 };
    const b: CodSettlement = {
      id: crypto.randomUUID(), provider: body.provider, reference: body.reference, period: body.period, status: 'pending', settledAt: null, createdAt: new Date().toISOString(),
      totalHalalas: picked.reduce((n, s) => n + s!.codAmountHalalas, 0), shipmentIds: body.shipmentIds,
    };
    state.settlements.set(b.id, b);
    return ok(b);
  },
  async settle(token, _l, id) {
    if (limited(token)) return denied;
    const b = state.settlements.get(id);
    if (!b) return notFound;
    if (b.status === 'pending') Object.assign(b, { status: 'settled', settledAt: new Date().toISOString() });
    return ok(b);
  },
};
