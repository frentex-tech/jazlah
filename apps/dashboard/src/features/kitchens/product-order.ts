// The admin product's order type and cook options (contract §5.4) without React: what the form sends, which refusals
// land on its fields, and the cook option rows' checks. Relative imports with extensions: the unit test runs under plain node.
import { halalasOf, sarInput } from '../../lib/money.ts';
import type { Product } from '../catalog/types.ts';
import { COOK_EXTRA, type CookOption, type OrderType, type ProductCookingBody } from './schema.ts';

export type OrderDraft = { orderType: OrderType; dishId: string };

/** The product's saved order type and dish; a new product is ready meat. */
export function orderDraftOf(p: Pick<Product, 'orderType' | 'dishId'> | null): OrderDraft {
  return { orderType: p?.orderType ?? 'ready_meat', dishId: p?.dishId ?? '' };
}

/**
 * The fields the product body gains: none with the flag off, or when the type and dish are the saved ones (`saved`,
 * null on create: ready meat). A PUT without `orderType` keeps the product's; an Adha product keeps its type.
 */
export function orderBody(d: OrderDraft, saved: OrderDraft | null, on: boolean): { orderType?: OrderType; dishId?: string } {
  const was = saved ?? { orderType: 'ready_meat', dishId: '' };
  if (!on || (d.orderType === was.orderType && (d.orderType !== 'cooked' || d.dishId === was.dishId))) return {};
  return d.orderType === 'cooked' ? { orderType: 'cooked', dishId: d.dishId } : { orderType: d.orderType };
}

/**
 * The order-type field a refusal belongs to (and its reason), or null: COOKING_PLATFORM_ONLY on the type, a
 * VALIDATION_FAILED path `dishId`/`orderType`, FEATURE_DISABLED `adha` on the type (adha §1), and NOT_FOUND with `details.field` `dishId` (an unknown or deleted dish).
 */
export function orderErrorOf(code: string, details: unknown): { field: 'orderType' | 'dishId'; reason: string } | null {
  if (code === 'COOKING_PLATFORM_ONLY') return { field: 'orderType', reason: 'platformOnly' };
  if (code === 'FEATURE_DISABLED' && (details as { feature?: unknown } | undefined)?.feature === 'adha') return { field: 'orderType', reason: 'adhaOff' };
  if (code === 'NOT_FOUND') return (details as { field?: unknown } | undefined)?.field === 'dishId' ? { field: 'dishId', reason: 'notFound' } : null;
  if (code === 'VALIDATION_FAILED' && Array.isArray(details)) {
    const hit = (details as { field?: string }[]).find((d) => d.field === 'dishId' || d.field === 'orderType');
    if (hit) return { field: hit.field as 'orderType' | 'dishId', reason: hit.field === 'dishId' ? 'dishRequired' : 'invalid' };
  }
  return null;
}

/** A cook option as the section edits it: the extra price in SAR as typed. */
export type CookRow = { key: string; dishId: string; price: string };
let seq = 0;
export const cookRow = (dishId = '', price = ''): CookRow => ({ key: `cook-${++seq}`, dishId, price });
export const cookRowsOf = (options: CookOption[]): CookRow[] => options.map((o) => cookRow(o.dishId, sarInput(o.extraPriceHalalas)));

/** The PUT body, or the rows' errors by index: a dish to choose, a price that is not an amount, a dish twice. */
export function cookBody(rows: CookRow[]): { body: ProductCookingBody } | { errors: Record<number, { dishId?: string; price?: string }> } {
  const errors: Record<number, { dishId?: string; price?: string }> = {};
  const cookOptions = rows.map((r, i) => {
    const extra = r.price.trim() ? halalasOf(r.price) : 0; // empty: no extra price
    const e: { dishId?: string; price?: string } = {};
    if (!r.dishId) e.dishId = 'required';
    else if (rows.findIndex((x) => x.dishId === r.dishId) < i) e.dishId = 'duplicate';
    if (extra === null || extra < COOK_EXTRA[0] || extra > COOK_EXTRA[1]) e.price = 'invalid';
    if (e.dishId || e.price) errors[i] = e;
    return { dishId: r.dishId, extraPriceHalalas: extra ?? 0 };
  });
  return Object.keys(errors).length ? { errors } : { body: { cookOptions } };
}
