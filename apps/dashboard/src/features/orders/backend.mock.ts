// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts, so a production
// build leaves it out. Seeds follow the rows of 135:47501 and the detail of 135:49134, in the shapes of openapi.json. The
// vendor session is «مجازر الفلاح» (as the vendor products mock). An access token ending in «-limited» (admin or vendor) is
// answered PERMISSION_DENIED (135:48887, 135:50278). New orders are pushed to `watch` listeners, like the realtime
// `order.created` planned with ORD-API-3.
import { mockVendors } from '@/features/admin-vendors/backend.mock';
import { mockFlags } from '@/features/flags/backend.mock';
import { type AdminCookingJob, adminJobOf, type OrderCookingJob } from '@/features/cooking/types';
import { mockOperations } from '@/features/operations/backend.mock';
import type { ApiResult } from '@/lib/auth/panel-session';
import { addDays, riyadhToday } from '@/lib/date';
import type { OrderChangeHint, OrdersBackend, OrdersPanel } from './backend';
import { canReschedule, canTransition, nextStatuses } from './state-machine';
import type { DayOption, Name, Order, OrderItem, OrderStatus, OrderSummary, PaymentMethod, TimelineEntry } from './types';
import { STATUSES } from './types';

/** An order as stored: `allowedTransitions` is worked out for each caller when answered. */
type Stored = Omit<Order, 'allowedTransitions' | 'canCancel' | 'canComplain' | 'courier' | 'timeline'> & { courier?: Order['courier'] };

const vendorByEn = (en: string) => [...mockVendors.values()].find((v) => v.name.en === en)!;
const myVendor = () => vendorByEn('Al Falah Butchery');
const IMG = ['/login/vendor.jpg', '/login/admin.jpg'];

const n = (ar: string, en: string): Name => ({ ar, en });
const option = (ar: string, en: string) => ({ id: crypto.randomUUID(), name: n(ar, en) });
const size = (approxWeightGrams: number, tag: Name | null = null) => ({ id: crypto.randomUUID(), approxWeightGrams, tag });
function item(name: Name, unit: number, quantity: number, i: number, opts: Partial<OrderItem> = {}): OrderItem {
  return {
    id: crypto.randomUUID(), productId: crypto.randomUUID(), name, imageUrl: IMG[i % 2]!, size: size(0), cutting: null, packaging: null, exclusions: [],
    cook: null, notes: null, quantity, unitPriceHalalas: unit, totalHalalas: unit * quantity, ...opts,
  };
}
const ribeye = (q = 2) =>
  item(n('ريب آي بقري طازج 500 جم', 'Fresh beef ribeye 500 g'), 8900, q, 0, { size: size(500), cutting: option('ستيك', 'Steak'), packaging: 'vacuum', exclusions: [option('الدهن', 'Fat')] });
const lamb = () => item(n('فخذ ضأن نعيمي', 'Naimi lamb leg'), 5200, 1, 1, { size: size(1000, n('كيلو', '1 kg')), cutting: option('مكعبات', 'Cubes') });
const strips = () => item(n('ستربس بقري شرائح', 'Beef strips'), 1500, 1, 2, { size: size(250), packaging: 'trays' });

type Seed = { id?: string; cooking?: true; no: number; customer: string; phone: string; vendor: string; status: OrderStatus; method: PaymentMethod; total: number; at: string; pickup?: boolean; items?: OrderItem[]; wallet?: number };
// The rows of 135:47501 (newest first), plus a COD order waiting for review and a pickup order, both «مجازر الفلاح».
const SEEDS: Seed[] = [
  { no: 483, customer: 'عبدالله الزهراني', phone: '+966 55 777 1290', vendor: 'Al Falah Butchery', status: 'new', method: 'cod', total: 17800, at: '2026-11-10T09:40:00.000Z', items: [ribeye()] },
  { no: 482, customer: 'سعد العتيبي', phone: '+966 55 123 4567', vendor: 'Al Falah Butchery', status: 'preparing', method: 'mada', total: 24500, at: '2026-11-10T07:02:00.000Z', items: [ribeye(), lamb(), strips()] },
  { no: 481, customer: 'نورة القحطاني', phone: '+966 50 222 8811', vendor: 'Riyadh Carcasses', status: 'delivered', method: 'applepay', total: 118000, at: '2026-11-10T06:20:00.000Z' },
  { no: 480, customer: 'فهد الدوسري', phone: '+966 54 310 9922', vendor: 'Al Falah Butchery', status: 'out_for_delivery', method: 'cod', total: 8900, at: '2026-11-09T12:10:00.000Z' },
  { no: 479, customer: 'منيرة الشمري', phone: '+966 56 880 4410', vendor: 'Al Rai Markets', status: 'cancelled', method: 'mada', total: 43000, at: '2026-11-09T10:00:00.000Z' },
  { no: 478, customer: 'محمد الشهري', phone: '+966 53 645 1200', vendor: 'Riyadh Carcasses', status: 'confirmed', method: 'applepay', total: 31250, at: '2026-11-09T08:30:00.000Z' },
  { no: 477, customer: 'ريم الحربي', phone: '+966 55 901 3374', vendor: 'Al Falah Butchery', status: 'delivered', method: 'card', total: 64500, at: '2026-11-08T11:45:00.000Z' },
  { no: 476, customer: 'خالد المطيري', phone: '+966 50 414 7781', vendor: 'Al Rai Markets', status: 'preparing', method: 'cod', total: 19800, at: '2026-11-08T07:15:00.000Z' },
  { no: 475, customer: 'هند السبيعي', phone: '+966 59 120 6655', vendor: 'Al Falah Butchery', status: 'ready', method: 'wallet', total: 5200, at: '2026-11-08T06:00:00.000Z', pickup: true, items: [lamb()] },
  // Returned after a failed delivery: the wallet part came back with the return, the card part waits for «استرداد».
  { no: 474, customer: 'تركي العنزي', phone: '+966 55 300 7710', vendor: 'Al Falah Butchery', status: 'returned', method: 'card', total: 30000, at: '2026-11-07T09:00:00.000Z', wallet: 5000 },
  // KIT-DSH-1: JAZLA's cooked order with its cooking job (kitchens contract §5.6/§5.7 example), the meat being prepared.
  { cooking: true, no: 470, customer: 'لمى العسيري', phone: '+966 55 210 3388', vendor: 'JAZLA', status: 'preparing', method: 'mada', total: 101500, at: '2026-11-10T08:00:00.000Z', items: [item(n('مندي لحم', 'Lamb mandi'), 25000, 4, 0, { cook: option('مندي', 'Mandi') })] },
  // Delivered cash on delivery the courier still holds: «تسويات الدفع عند الاستلام» (DLV-DSH-1).
  { no: 473, customer: 'سلمان الغامدي', phone: '+966 50 640 2231', vendor: 'Al Rai Markets', status: 'delivered', method: 'cod', total: 23400, at: '2026-11-07T07:00:00.000Z' },
];

// Optional delivery scenarios for local dialog review. Keep the standard e2e list unchanged.
if (process.env.DASHBOARD_DIALOG_FIXTURES === '1') {
  const delivery = { customer: 'عميل تجريبي', phone: '••••', vendor: 'Al Falah Butchery', method: 'wallet', total: 5200 } as const;
  SEEDS.push(
    { ...delivery, items: [lamb()], id: '00000000-0000-4000-8000-000000000490', no: 490, status: 'ready', at: '2026-11-10T10:00:00.000Z' },
    { ...delivery, items: [lamb()], no: 491, status: 'delivery_failed', at: '2026-11-10T10:10:00.000Z' },
  );
}

// The path each status took from `confirmed`, for the history of the seeds (one step every 15 minutes).
const PATH: OrderStatus[] = ['confirmed', 'preparing', 'ready', 'picked_up', 'out_for_delivery', 'delivered'];
function historyOf(status: OrderStatus, at: string, method: PaymentMethod, pickup: boolean): Order['history'] {
  const t = (i: number) => new Date(Date.parse(at) + i * 13 * 60_000).toISOString();
  const first = method === 'cod' || method === 'wallet' ? 'new' : 'pending_payment';
  const h: Order['history'] = [{ from: null, to: first, actorType: 'customer', note: null, at: t(0) }];
  if (status === 'new') return h;
  if (status === 'cancelled') return [...h, { from: first, to: 'cancelled', actorType: 'admin', note: null, at: t(1) }];
  if (status === 'returned' || status === 'delivery_failed') {
    const r = historyOf('out_for_delivery', at, method, pickup);
    r.push({ from: 'out_for_delivery', to: 'delivery_failed', actorType: 'delivery', note: null, at: t(7) });
    if (status === 'returned') r.push({ from: 'delivery_failed', to: 'returned', actorType: 'admin', note: null, at: t(8) });
    return r;
  }
  const path = pickup ? ['confirmed', 'preparing', 'ready', 'collected'] : PATH;
  const end = path.indexOf(status);
  let from: OrderStatus = first;
  path.slice(0, end + 1).forEach((to, i) => {
    h.push({ from, to: to as OrderStatus, actorType: i === 0 ? (first === 'new' ? 'admin' : 'system') : i < 3 ? 'vendor' : 'delivery', note: null, at: t(i + 1) });
    from = to as OrderStatus;
  });
  return h;
}

const numberOf = (createdAt: string, no: number) => `JZ-${riyadhToday(new Date(createdAt)).slice(2).replace(/-/g, '')}-${String(no).padStart(4, '0')}`;
const OPEN: OrderStatus[] = ['pending_payment', 'new', 'confirmed', 'preparing', 'ready'];

function build(s: Seed): Stored {
  const v = vendorByEn(s.vendor);
  const pickup = !!s.pickup;
  const items = s.items ?? [item(n('ذبيحة نعيمي كاملة', 'Whole Naimi carcass'), s.total, 1, s.no, { size: size(18000) })];
  const subtotal = items.reduce((a, i) => a + i.totalHalalas, 0);
  const deliveryFee = pickup ? 0 : s.total - subtotal;
  // Cash on delivery and wallet only charge nothing online: no payment record (status null).
  const online = s.method !== 'cod' && s.method !== 'wallet';
  return {
    id: s.id ?? crypto.randomUUID(), number: numberOf(s.at, s.no), status: s.status, orderType: 'ready_meat', fulfilment: pickup ? 'pickup' : 'delivery',
    vendor: { id: v.id, name: v.name, phone: v.contactPhone, location: v.location, city: v.city }, customer: { id: crypto.randomUUID(), name: s.customer, phone: s.phone },
    paymentMethod: s.method, totalHalalas: s.total, fulfilmentDate: OPEN.includes(s.status) ? addDays(riyadhToday(), 1) : riyadhToday(new Date(s.at)), createdAt: s.at, items,
    address: pickup
      ? null
      : { label: 'المنزل', location: { latitude: 24.8125, longitude: 46.6114 }, city: 'الرياض', district: 'حي الملقا', street: 'شارع أنس بن مالك', building: null, shortNationalAddress: null, driverInstructions: 'البوابة الثانية' },
    pickupPoint: pickup ? { name: v.name, address: n(`${v.city ?? ''}، طريق الملك فهد`, `King Fahd Road, ${v.city ?? ''}`), location: v.location, phone: v.contactPhone, hours: { start: '08:00', end: '22:00' } } : null,
    window: pickup ? null : { start: '16:00', end: '18:00' },
    subtotalHalalas: subtotal, discountHalalas: 0, pointsDiscountHalalas: 0, deliveryFeeHalalas: deliveryFee, vatHalalas: Math.round((s.total * 15) / 115), couponCode: null,
    notes: s.no === 482 ? 'الرجاء الاتصال قبل الوصول بربع ساعة' : null,
    cancelReason: s.status === 'cancelled' ? 'طلب العميل الإلغاء' : null,
    expiresAt: null,
    payment: {
      method: s.method, status: online ? (s.status === 'cancelled' ? 'refunded' : 'captured') : null, paymentId: online ? crypto.randomUUID() : null,
      walletHalalas: s.method === 'wallet' ? s.total : (s.wallet ?? 0), walletRestoredHalalas: 0,
      walletPaidHalalas: s.method === 'wallet' ? s.total : (s.wallet ?? 0),
      cardOrCashPaidHalalas: online ? (s.status === 'cancelled' ? 0 : s.total - (s.wallet ?? 0)) : s.method === 'cod' && ['delivered', 'collected'].includes(s.status) ? s.total : 0,
      // A return gives the wallet part back at once; the card part waits for «استرداد».
      walletGivenBackHalalas: s.status === 'returned' ? (s.wallet ?? 0) : 0, cardLast4: ['mada', 'card'].includes(s.method) ? '4821' : null,
    },
    refunds: s.status === 'cancelled' ? [{ id: crypto.randomUUID(), amountHalalas: s.total, destination: 'original', status: 'succeeded', reason: 'طلب العميل الإلغاء', createdAt: s.at, overdue: false }] : [],
    history: historyOf(s.status, s.at, s.method, pickup),
    refundableHalalas: s.status === 'returned' && online ? s.total - (s.wallet ?? 0) : 0,
    refundableCardHalalas: s.status === 'returned' && online ? s.total - (s.wallet ?? 0) : 0,
    internalNote: null,
    occasionRequestId: null,
    serviceFeeHalalas: 0,
    paidHalalas: (s.method === 'wallet' ? s.total : (s.wallet ?? 0)) + (online ? (s.status === 'cancelled' ? 0 : s.total - (s.wallet ?? 0)) : s.method === 'cod' && ['delivered', 'collected'].includes(s.status) ? s.total : 0),
    cashToCollectHalalas: s.method === 'cod' ? s.total - (s.wallet ?? 0) : 0,
    adha: null,
  };
}

/** KIT-DSH-1: the §5.7 example job of a cooking seed, due at the window's start (16:00 Riyadh) of its day. */
function cookingJobOf(o: Stored): AdminCookingJob {
  const dueAt = new Date(Date.parse(`${o.fulfilmentDate}T13:00:00Z`)).toISOString();
  const before = (m: number) => new Date(Date.parse(dueAt) - m * 60_000).toISOString();
  return {
    id: 'c00c1700-0006-4000-8000-000000000001', orderId: o.id, orderNumber: o.number, orderType: o.orderType, status: 'meat_preparing',
    items: [{ dish: { id: 'c00c1700-0002-4000-8000-000000000001', name: n('مندي لحم', 'Lamb mandi') }, quantity: 4, servings: 16, notes: null }], quantity: 4, servings: 16,
    kitchen: { id: 'c00c1700-0006-4000-8000-000000000002', name: n('مطبخ الريان', 'Al Rayyan Kitchen') }, zone: { id: 'c00c1700-0001-4000-8000-000000000001', name: n('شمال الرياض', 'North Riyadh') },
    dueAt, assignBy: before(420), assignedBy: 'auto', customerNotes: 'بدون بهارات حارة', occasionTypeName: null, vendorName: n('جزلة', 'Jazlah'), meatCourier: null,
    timestamps: { assignedAt: before(450), meatPreparingAt: before(400), meatSentAt: null, meatReceivedAt: null, cookingAt: null, readyAt: null, pickedUpAt: null, deliveredAt: null, cancelledAt: null },
    lateMinutes: null,
  };
}
/** §5.6: the customer's steps of a job (current stage from its status, each stage's time from its timestamp), the job in `job`. */
const STAGE_AT = [['preparing', 'meatPreparingAt'], ['at_kitchen', 'meatSentAt'], ['cooking', 'cookingAt'], ['ready', 'readyAt'], ['on_the_way', 'pickedUpAt']] as const;
const STAGE_OF: Record<AdminCookingJob['status'], OrderCookingJob['stage']> = {
  unassigned: 'preparing', assigned: 'preparing', meat_preparing: 'preparing', meat_sent: 'at_kitchen', received: 'at_kitchen', cooking: 'cooking',
  ready: 'ready', picked_up: 'on_the_way', cancelled: 'cancelled',
};
const orderCookingJob = (job: AdminCookingJob): OrderCookingJob => ({
  stage: STAGE_OF[job.status], kitchenName: job.kitchen?.name ?? null, dueAt: job.dueAt,
  stages: STAGE_AT.map(([stage, k]) => ({ stage, at: job.timestamps[k] })), job,
});
const kitchensOn = async () => {
  const f = await mockFlags.flags('');
  return f.ok && f.data.kitchens;
};

/** The mock's push: a full summary on `order.created`, the ids-only hint on `order.updated` (like the relay). */
type MockListener = { onOrder: (o: OrderSummary) => void; onChanged: (hint: OrderChangeHint | undefined) => void };
type State = { orders: Map<string, Stored>; listeners: Set<MockListener>; seq: number };
const g = globalThis as { __orders?: State };
const state: State = (g.__orders ??= {
  orders: new Map(SEEDS.map((s) => { const o = build(s); if (s.cooking) { o.orderType = 'cooked'; o.cookingJob = orderCookingJob(cookingJobOf(o)); } return o; }).map((o) => [o.id, o])),
  listeners: new Set(),
  seq: 484,
});

const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const notFound = { ok: false, code: 'NOT_FOUND', status: 404 } as const;
const limited = (token: string) => token.endsWith('-limited');
const ok = <T>(data: T): ApiResult<T> => ({ ok: true, data: structuredClone(data) });
const summary = (o: Stored): OrderSummary => ({
  id: o.id, number: o.number, status: o.status, orderType: o.orderType, fulfilment: o.fulfilment, fulfilmentDate: o.fulfilmentDate, vendor: o.vendor,
  itemCount: o.items.length, itemNames: o.items.slice(0, 3).map((line) => line.name),
  customer: o.customer, paymentMethod: o.paymentMethod, totalHalalas: o.totalHalalas, createdAt: o.createdAt,
  refundPendingHalalas: ['returned', 'cancelled'].includes(o.status) ? o.refundableHalalas : 0, hasCookingJob: !!o.cookingJob,
});
/** The order as the caller gets it, with the moves it may make. */
/** The admin's full timeline, as the API merges it: status moves and refunds, oldest first (#724). */
const AR: Partial<Record<OrderStatus, string>> = { new: 'جديد', pending_payment: 'بانتظار الدفع', confirmed: 'مؤكد', preparing: 'قيد التجهيز', ready: 'جاهز', picked_up: 'استلمه المندوب', out_for_delivery: 'في الطريق', delivered: 'تم التوصيل', cancelled: 'ملغى', delivery_failed: 'تعذّر التسليم', returned: 'مرتجع', collected: 'تم الاستلام' };
// The §5.6 cooking lines (#851's OrderTimelineKind); the labels are the API's words, as every timeline line.
const COOKING_LINES = [
  ['assignedAt', 'cooking_assigned', 'أُسند الطبخ إلى المطبخ', 'Cooking assigned to the kitchen'],
  ['meatSentAt', 'cooking_meat_sent', 'أُرسل اللحم إلى المطبخ', 'Meat sent to the kitchen'],
  ['meatReceivedAt', 'cooking_received', 'استلم المطبخ اللحم', 'The kitchen received the meat'],
  ['cookingAt', 'cooking_started', 'بدأ الطبخ', 'Cooking started'],
  ['readyAt', 'cooking_ready', 'الطبخ جاهز', 'Cooking ready'],
] as const;
const cookingTimeline = (j: AdminCookingJob | null): TimelineEntry[] =>
  !j ? [] : COOKING_LINES.flatMap(([k, kind, labelAr, labelEn]) => {
    const at = j.timestamps[k];
    return at ? [{ at, kind, labelAr, labelEn, amountHalalas: null, actorName: k === 'assignedAt' || k === 'meatSentAt' ? null : (j.kitchen?.name.ar ?? null) }] : [];
  });
const timelineOf = (o: Stored, kitchens: boolean): TimelineEntry[] =>
  [
    ...(kitchens ? cookingTimeline(adminJobOf(o)) : []),
    ...o.history.map((h): TimelineEntry => ({ at: h.at, kind: 'status_changed', labelAr: `الحالة: ${AR[h.to] ?? h.to}`, labelEn: `Status: ${h.to}`, amountHalalas: null, actorName: h.actorType === 'admin' ? 'سارة' : null, occasionPart: null })),
    ...o.refunds.map((x): TimelineEntry => ({
      at: x.createdAt, kind: 'refund_created', labelAr: `استرداد إلى ${x.destination === 'wallet' ? 'المحفظة' : 'وسيلة الدفع'}`, labelEn: `Refund to the ${x.destination === 'wallet' ? 'wallet' : 'card'}`, amountHalalas: x.amountHalalas, actorName: null, occasionPart: null,
    })),
  ].sort((a, b) => a.at.localeCompare(b.at));
const out = async (o: Stored, panel: OrdersPanel): Promise<ApiResult<Order>> => {
  const kitchens = await kitchensOn();
  // KIT-DSH-1: §5.6 `cookingJob`, null when there is none or the flag is off.
  return ok({ ...o, cookingJob: kitchens ? (o.cookingJob ?? null) : null, ...(panel !== 'admin' && { refundableHalalas: 0, refundableCardHalalas: 0, internalNote: null }), timeline: panel === 'admin' ? timelineOf(o, kitchens) : [], allowedTransitions: nextStatuses(o, panel), canCancel: panel === 'admin' && !['delivered', 'collected', 'returned', 'cancelled'].includes(o.status), canComplain: false, courier: o.courier ?? courierOf(o) } satisfies Order);
};
/** The mock's manual courier: recorded once a delivery order is on its way. */
const courierOf = (o: Stored): Order['courier'] =>
  o.fulfilment === 'delivery' && ['out_for_delivery', 'delivered', 'delivery_failed'].includes(o.status) ? { name: 'ماجد الحربي', phone: '+966551234567' } : null;
/** The order when this panel may see it: a vendor only its own (ORD-API-3: vendor A can't see vendor B's orders). */
function visible(token: string, panel: OrdersPanel, id: string): ApiResult<Stored> {
  if (limited(token)) return denied;
  const o = state.orders.get(id);
  return o && (panel === 'admin' || o.vendor.id === myVendor().id) ? { ok: true, data: o } : notFound;
}
const move = (o: Stored, to: OrderStatus, actorType: Order['history'][number]['actorType'], note: string | null = null) => {
  o.history.push({ from: o.status, to, actorType, note, at: new Date().toISOString() });
  o.status = to;
  // Like the API's committed event: every listener hears that this order changed.
  state.listeners.forEach((listener) => listener.onChanged({ orderId: o.id, status: to }));
};
/** For the delivery mock (DLV-DSH-1): the orders, their courier, and a move as an admin (a shipment moves its order). */
export const mockOrderStore = { orders: () => [...state.orders.values()], courier: (o: Stored) => o.courier ?? courierOf(o), move: (o: Stored, to: OrderStatus) => move(o, to, 'admin') };

async function daysFor(o: Stored): Promise<DayOption[]> {
  const r = await mockOperations.get('mock', 'ar');
  if (!r.ok) return [];
  const s = r.data;
  const today = riyadhToday();
  return Array.from({ length: s.bookingHorizonDays }, (_, i) => {
    const date = addDays(today, i);
    const closed = s.closedDays.some((c) => c.date === date && (c.scope === 'both' || c.scope === o.fulfilment));
    const reason = i === 0 ? 'PAST_CUTOFF' : closed ? 'CLOSED' : null;
    return { date, isAvailable: !reason, reason, window: reason ? null : s.deliveryWindow, slots: null };
  });
}

export const mockOrders: OrdersBackend = {
  async assignCourier(token, _lang, orderId, { courierName, courierPhone }) {
    const r = visible(token, 'admin', orderId);
    if (!r.ok) return r;
    const o = r.data;
    // The mock opens a shipment once a delivery order is ready, like the API's dispatch.
    if (o.fulfilment !== 'delivery' || !['ready', 'picked_up', 'out_for_delivery', 'delivery_failed'].includes(o.status)) return { ok: false, code: 'ORDER_SHIPMENT_REQUIRED', status: 409 };
    o.courier = { name: courierName, phone: courierPhone };
    const at = new Date().toISOString();
    return ok({
      id: `5a1e0000-0000-4000-8000-${o.number.replace(/\D/g, '').padStart(12, '0').slice(-12)}`, orderId: o.id, orderNumber: o.number, deliveryDate: o.fulfilmentDate, window: o.window,
      vendorId: o.vendor.id, provider: 'manual', externalId: null, status: 'assigned', active: true, courierName, courierPhone, trackingUrl: null, codAmountHalalas: o.paymentMethod === 'cod' ? o.totalHalalas : 0, attempts: 1, createdAt: at, history: [],
    });
  },
  async board(token, _lang, { date, vendorId }) {
    if (limited(token)) return denied;
    const day = [...state.orders.values()].filter((o) => o.fulfilmentDate === date && (!vendorId || o.vendor.id === vendorId)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return ok({ date, columns: STATUSES.map((status) => ({ status, orders: day.filter((o) => o.status === status).map(summary) })) });
  },
  async exportCsv(token, _lang, { from, to, status, vendorId }) {
    if (limited(token)) return denied;
    const rows = [...state.orders.values()]
      .filter((o) => o.createdAt.slice(0, 10) >= from && o.createdAt.slice(0, 10) <= to && (!status || o.status === status) && (!vendorId || o.vendor.id === vendorId))
      .map((o) => [o.number, o.createdAt, o.status, o.vendor.name.ar, o.customer.name ?? '', o.paymentMethod, o.totalHalalas].join(','));
    return ok({ fileName: `orders-${from}-${to}.csv`, content: `\uFEFFnumber,createdAt,status,vendor,customer,paymentMethod,totalHalalas\n${rows.join('\n')}\n` });
  },
  async list(token, _lang, panel, { status, paymentMethod, vendorId, fulfilmentDate, q, cursor, limit = 20, refundPending }) {
    if (limited(token)) return denied;
    const words = q?.replace('#', '').trim().toLowerCase();
    const rows = [...state.orders.values()]
      .filter((o) => (panel === 'admin' ? !vendorId || o.vendor.id === vendorId : o.vendor.id === myVendor().id))
      .filter((o) => (!status || o.status === status) && (!paymentMethod || o.paymentMethod === paymentMethod) && (!fulfilmentDate || o.fulfilmentDate === fulfilmentDate))
      .filter((o) => refundPending !== 'true' || (panel === 'admin' && ['returned', 'cancelled'].includes(o.status) && o.refundableHalalas > 0))
      .filter((o) => !words || o.number.toLowerCase().includes(words) || !!o.customer.name?.includes(words) || (!!words.replace(/\D/g, '') && o.customer.phone.replace(/\D/g, '').includes(words.replace(/\D/g, ''))))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const start = Number(cursor ?? 0);
    const next = start + limit < rows.length ? String(start + limit) : null;
    return ok({ items: rows.slice(start, start + limit).map(summary), nextCursor: next });
  },
  async setInternalNote(token, _lang, id, note) {
    const r = visible(token, 'admin', id);
    if (!r.ok) return r;
    r.data.internalNote = note.trim() || null;
    return out(r.data, 'admin');
  },
  async get(token, _lang, panel, id) {
    const r = visible(token, panel, id);
    return r.ok ? out(r.data, panel) : r;
  },
  async transition(token, _lang, panel, id, { to, note, slaughteredAt }) {
    const r = visible(token, panel, id);
    if (!r.ok) return r;
    if (!canTransition(r.data, to, panel)) return { ok: false, code: 'ORDER_TRANSITION_NOT_ALLOWED', status: 409, details: { from: r.data.status, to } };
    // §8: a cooking order goes ready only when its kitchen marks it.
    if (to === 'ready' && r.data.cookingJob && (await kitchensOn())) return { ok: false, code: 'ORDER_READY_BY_KITCHEN', status: 409 };
    if (to === 'preparing') {
      if (slaughteredAt && Date.parse(slaughteredAt) > Date.now()) return { ok: false, code: 'SLAUGHTER_TIME_INVALID', status: 400 };
      if (['carcass', 'adha'].includes(r.data.orderType) && !r.data.slaughteredAt && !slaughteredAt) return { ok: false, code: 'SLAUGHTER_TIME_REQUIRED', status: 400 };
      if (slaughteredAt) r.data.slaughteredAt = slaughteredAt;
    }
    move(r.data, to, panel, note ?? null);
    // A plain cancel (COD reject): nothing was captured, so nothing to refund; the note is the reason.
    if (to === 'cancelled') {
      r.data.cancelReason = note ?? null;
      if (r.data.payment.status && r.data.payment.status !== 'captured') r.data.payment.status = 'cancelled';
    }
    return out(r.data, panel);
  },
  async action(token, lang, panel, id, action, { slaughteredAt }) {
    const result = visible(token, panel, id);
    if (!result.ok) return result;
    const o = result.data;
    if (panel === 'admin' && !mockVendors.get(o.vendor.id)?.isPlatform) return { ok: false, code: 'NOT_FOUND', status: 404 };
    if (action === 'request-courier') {
      return o.status === 'ready' && o.fulfilment === 'delivery'
        ? out(o, panel)
        : { ok: false, code: 'ORDER_TRANSITION_NOT_ALLOWED', status: 409 };
    }
    const targets = { accept: 'confirmed', 'start-preparing': 'preparing', 'mark-ready': 'ready', 'mark-collected': 'collected' } as const;
    return mockOrders.transition(token, lang, panel, id, { to: targets[action], slaughteredAt });
  },
  async saveFreshness(token, _lang, panel, id, { slaughteredAt, mediaIds }) {
    const result = visible(token, panel, id);
    if (!result.ok) return result;
    const order = result.data;
    if (panel === 'admin' && !mockVendors.get(order.vendor.id)?.isPlatform) return { ok: false, code: 'NOT_FOUND', status: 404 };
    if (order.status !== 'preparing' && order.status !== 'ready') return { ok: false, code: 'ORDER_TRANSITION_NOT_ALLOWED', status: 409 };
    if (Date.parse(slaughteredAt) > Date.now()) return { ok: false, code: 'SLAUGHTER_TIME_INVALID', status: 400 };
    if (order.slaughteredAt && Date.parse(order.slaughteredAt) !== Date.parse(slaughteredAt)) return { ok: false, code: 'CONFLICT', status: 409 };
    const freshness = { orderId: id, slaughteredAt, mediaIds, media: [], vetName: null, vetStampMediaId: null, vetStampUrl: null };
    order.freshness = freshness;
    return ok(freshness);
  },
  async cancel(token, _lang, id, { reason, refundTo, refundHalalas }) {
    const r = visible(token, 'admin', id);
    if (!r.ok) return r;
    const o = r.data;
    if (!canTransition(o, 'cancelled', 'admin')) return { ok: false, code: 'ORDER_TRANSITION_NOT_ALLOWED', status: 409, details: { from: o.status, to: 'cancelled' } };
    // As CAN-API-1: `card` sends back to the card as much as it took, the rest to the wallet; `wallet` all to the wallet.
    const now = new Date().toISOString();
    const paid = o.payment.status === 'captured' ? o.totalHalalas - o.payment.walletHalalas : 0;
    const refundable = paid + o.payment.walletHalalas;
    const amount = refundHalalas ?? refundable;
    if (amount > refundable) return { ok: false, code: 'REFUND_EXCEEDS_PAID', status: 422, details: { refundableHalalas: refundable } };
    const toCard = refundTo === 'card' ? Math.min(amount, paid) : 0;
    const refund = (amountHalalas: number, destination: 'wallet' | 'original') =>
      ({ id: crypto.randomUUID(), amountHalalas, destination, status: destination === 'wallet' ? 'succeeded' : 'pending', reason, createdAt: now, overdue: false }) as const;
    if (toCard > 0) o.refunds.push(refund(toCard, 'original'));
    if (amount - toCard > 0) o.refunds.push(refund(amount - toCard, 'wallet'));
    if (o.payment.status) o.payment.status = o.refunds.length ? 'refunded' : 'cancelled';
    // A partial refund leaves the rest held for «استرداد» (#715); the card takes one refund only.
    o.refundableHalalas = refundable - amount;
    o.refundableCardHalalas = toCard > 0 ? 0 : Math.min(paid, o.refundableHalalas);
    o.cancelReason = reason;
    move(o, 'cancelled', 'admin', reason);
    return out(o, 'admin');
  },
  async refund(token, _lang, id, _key, { reason, refundTo, refundHalalas }) {
    const r = visible(token, 'admin', id);
    if (!r.ok) return r;
    const o = r.data;
    if (o.status !== 'returned' && !(o.status === 'cancelled' && o.refundableHalalas > 0)) return { ok: false, code: 'ORDER_NOT_RETURNED', status: 409, details: { status: o.status } };
    // As the API: `card` back to the card as far as it takes it (once), the rest to the wallet; `wallet` all to the wallet.
    const amount = refundHalalas ?? o.refundableHalalas;
    if (amount > o.refundableHalalas) return { ok: false, code: 'REFUND_EXCEEDS_PAID', status: 422, details: { refundableHalalas: o.refundableHalalas } };
    const toCard = refundTo === 'card' ? Math.min(amount, o.refundableCardHalalas) : 0;
    const now = new Date().toISOString();
    if (toCard > 0) o.refunds.push({ id: crypto.randomUUID(), amountHalalas: toCard, destination: 'original', status: 'pending', reason, createdAt: now, overdue: false });
    if (amount - toCard > 0) o.refunds.push({ id: crypto.randomUUID(), amountHalalas: amount - toCard, destination: 'wallet', status: 'succeeded', reason, createdAt: now, overdue: false });
    o.refundableHalalas -= amount;
    o.refundableCardHalalas = toCard > 0 ? 0 : Math.min(o.refundableCardHalalas, o.refundableHalalas);
    return out(o, 'admin');
  },
  async rescheduleDays(token, _lang, id) {
    const r = visible(token, 'admin', id);
    return r.ok ? ok((await daysFor(r.data)).filter((d) => d.date !== r.data.fulfilmentDate)) : r; // the API leaves the current day out
  },
  async reschedule(token, _lang, id, date) {
    const r = visible(token, 'admin', id);
    if (!r.ok) return r;
    if (!canReschedule(r.data)) return { ok: false, code: 'ORDER_TRANSITION_NOT_ALLOWED', status: 409, details: { from: r.data.status } };
    const day = (await daysFor(r.data)).find((d) => d.date === date && d.date !== r.data.fulfilmentDate); // the current day is not on offer
    if (!day?.isAvailable) return { ok: false, code: 'DAY_NOT_AVAILABLE', status: 409, details: { reason: day?.reason ?? 'OUTSIDE_HORIZON' } };
    r.data.fulfilmentDate = date;
    if (r.data.window) r.data.window = day.window;
    return out(r.data, 'admin');
  },
  watch(token, panel, sinks) {
    // Like the API's rooms: this panel hears its own orders only (an admin every order).
    const mine = (orderId: string) => panel === 'admin' || state.orders.get(orderId)?.vendor.id === myVendor().id;
    const listener: MockListener = {
      onOrder: (o: OrderSummary) => {
        if (limited(token) || (panel !== 'admin' && o.vendor.id !== myVendor().id)) return;
        sinks.onOrder(structuredClone(o));
      },
      onChanged: (hint) => {
        if (hint?.orderId === undefined || limited(token) || !mine(hint.orderId)) return;
        sinks.onChanged(hint);
      },
    };
    state.listeners.add(listener);
    return () => void state.listeners.delete(listener);
  },
};

/**
 * A new order as checkout would place it (test builds only, through /api/mock-orders): «مجازر الفلاح» unless another mock
 * vendor's English name is given; COD orders wait for review (`new`), others arrive `confirmed`.
 */
export function mockPlaceOrder({ vendor = 'Al Falah Butchery', customer = 'عميل تجريبي', method = 'mada', carcass = false, ready = false }: { vendor?: string; customer?: string; method?: PaymentMethod; carcass?: boolean; ready?: boolean }) {
  const no = state.seq++;
  const known = [...mockVendors.values()].some((v) => v.name.en === vendor);
  const o = build({ no, customer, phone: '+966 55 000 0000', vendor: known ? vendor : 'Al Falah Butchery', status: ready ? 'ready' : method === 'cod' ? 'new' : 'confirmed', method, total: 19300, at: new Date().toISOString(), items: carcass ? undefined : [ribeye(), strips()] });
  if (carcass) o.orderType = 'carcass';
  state.orders.set(o.id, o);
  state.listeners.forEach((listener) => listener.onOrder(summary(o)));
  return summary(o);
}
