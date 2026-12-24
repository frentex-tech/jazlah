// The order of the Sprint 3 contract (docs/frontend/orders.md), as the generated client types it: one shape for every
// app. Money is integer halalas (VAT included), times ISO instants shown in Asia/Riyadh, dates `yyyy-MM-dd` Riyadh days.
// Type-only imports: the unit tests run under plain node.
import type { Schemas } from '../../api/client.ts';
import type { paths } from '../../api/schema';

export const STATUSES = [
  'pending_payment', 'new', 'confirmed', 'preparing', 'ready', 'picked_up', 'out_for_delivery', 'delivered', 'collected', 'cancelled', 'delivery_failed', 'returned',
] as const satisfies readonly Schemas['OrderStatus'][];
export const ORDER_ACTIONS = ['accept', 'start-preparing', 'mark-ready', 'mark-collected', 'request-courier'] as const;
export type OrderAction = (typeof ORDER_ACTIONS)[number];

export type OrderStatus = Schemas['OrderStatus'];
export const METHODS = ['mada', 'card', 'applepay', 'cod', 'wallet'] as const satisfies readonly Schemas['PaymentMethod'][];
export type PaymentMethod = Schemas['PaymentMethod'];
export type Actor = Schemas['OrderHistoryEntryResponseDto']['actorType'];
export type Name = Schemas['LocalizedTextResponseDto'];
export type Page<T> = { items: T[]; nextCursor: string | null };

export type OrderItem = Schemas['OrderItemResponseDto'];
export type OrderSummary = Schemas['OrderSummaryResponseDto'];
export type Order = Schemas['OrderResponseDto'];

/** The list query, with the contract's names (the admin's; the vendor's drops `vendorId` and `refundPending`). */
export type OrderQuery = NonNullable<paths['/v1/admin/orders']['get']['parameters']['query']>;
export type TimelineEntry = Schemas['OrderTimelineEntryResponseDto'];
export const NOTE_MAX = 1000;

/**
 * Sprint 4 shapes, not in the contract yet (docs/frontend/not-built-yet.md): the mock alone offers them, the page shows
 * them disabled on the API. A day offered for a reschedule, as the customer's checkout days (`CheckoutDayResponseDto`).
 */
export type DayOption = Pick<Schemas['CheckoutDayResponseDto'], 'date' | 'isAvailable' | 'reason' | 'window' | 'slots'>;
/** POST /v1/admin/orders/{id}/cancel: `refundHalalas` left out refunds all that can still be refunded. */
export type CancelBody = Schemas['AdminCancelOrderDto'];
/** POST /v1/admin/orders/{id}/refund: a returned order's held money; `refundHalalas` left out refunds all of `refundableHalalas`. */
export type RefundBody = Schemas['AdminRefundReturnedOrderDto'];

/** The export query (ADM-DSH-2 «تصدير»): Riyadh days, at most 31 with `from` and `to` both counted. */
export type ExportQuery = { from: string; to: string; status?: OrderStatus; vendorId?: string };
export const EXPORT_MAX_DAYS = 31;

/** Why an export range cannot be sent; null when it can. Days are `yyyy-MM-dd`. */
export function exportRangeError(from: string, to: string): 'required' | 'order' | 'maxRange' | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return 'required';
  const days = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;
  // Both days count (QA M-14): 1 to 31 December is 31 days.
  return days < 0 ? 'order' : days + 1 > EXPORT_MAX_DAYS ? 'maxRange' : null;
}

/** The CSV as Excel opens Arabic correctly: with one UTF-8 BOM (the API sends one; never two). */
export const withBom = (csv: string) => (csv.startsWith('\uFEFF') ? csv : `\uFEFF${csv}`);

/** The live board's lanes (VOP-DSH-1, 135:39184): the open statuses, grouped as the frame's four columns. */
export const LANES = { new: ['new', 'confirmed'], preparing: ['preparing'], ready: ['ready'], courier: ['picked_up', 'out_for_delivery'] } as const satisfies Record<string, readonly OrderStatus[]>;
export type Lane = keyof typeof LANES;
export type BoardQuery = { date: string; vendorId?: string };

/** The board's lanes, oldest first in each; finished, cancelled and failed orders are not on it. */
export function toLanes<O extends { status: OrderStatus; createdAt: string }>(orders: O[]): Record<Lane, O[]> {
  const out = { new: [], preparing: [], ready: [], courier: [] } as Record<Lane, O[]>;
  for (const o of [...orders].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const lane = (Object.keys(LANES) as Lane[]).find((l) => (LANES[l] as readonly OrderStatus[]).includes(o.status));
    if (lane) out[lane].push(o);
  }
  return out;
}

const KITCHEN_STEPS: readonly string[] = ['cooking_received', 'cooking_started', 'cooking_ready'];
/**
 * A timeline line's actor in the page's language. The API names the kitchen in Arabic only on the kitchen's own steps;
 * the job can't change kitchen once the meat arrives, so the order's job kitchen (`{ar,en}`) did them.
 */
export function timelineActor(e: Pick<Order['timeline'][number], 'kind' | 'actorName'>, kitchen: { ar: string; en: string } | null | undefined, locale: string) {
  return kitchen && KITCHEN_STEPS.includes(e.kind) && e.actorName === kitchen.ar ? kitchen[locale === 'en' ? 'en' : 'ar'] : e.actorName;
}
