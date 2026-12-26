import type { ClientSettings, Product } from '@/catalog';
import { MAX_QUANTITY, priceLine, type PackagingCode, type ProductSelection } from '@/features/catalog/pricing';

export const GUEST_CART_STORAGE_KEY = 'jazla:web:guest-cart:v1';
export const GUEST_CART_VERSION = 1;

export const CartError = {
  vendorMismatch: 'CART_VENDOR_MISMATCH',
  cookingIsolated: 'COOKING_CART_ISOLATED',
  adhaIsolated: 'ADHA_CART_ISOLATED',
} as const;

export type CartErrorCode = (typeof CartError)[keyof typeof CartError];
export type GuestOrderType = 'ready_meat' | 'cooked' | 'adha';

export type GuestCartItemInput = {
  productId: string;
  sizeId: string;
  cuttingStyleId: string | null;
  packaging: PackagingCode | null;
  exclusionItemIds: string[];
  cookDishId?: string | null;
  notes: string;
  quantity: number;
};

export type GuestCartEntry = {
  id: string;
  vendorId: string;
  orderType?: GuestOrderType;
  unitPriceSnapshot: number;
  item: GuestCartItemInput;
};

export type GuestCartState = {
  version: typeof GUEST_CART_VERSION;
  mergeId: string;
  vendorId: string | null;
  entries: GuestCartEntry[];
};

export type GuestCartIssue = {
  code: 'ITEM_UNAVAILABLE' | 'PRICE_CHANGED';
  lineId: string;
  oldUnitPriceHalalas: number | null;
  newUnitPriceHalalas: number | null;
};

export type PricedGuestLine = {
  id: string;
  item: GuestCartItemInput;
  product: Product | null;
  unitPriceHalalas: number;
  totalHalalas: number;
  unitPriceSnapshot: number;
  available: boolean;
};

export type PricedGuestCart = {
  vendorId: string | null;
  vendorName: Product['vendor']['name'] | null;
  lines: PricedGuestLine[];
  subtotalHalalas: number;
  discountHalalas: number;
  deliveryFeeHalalas: number;
  totalHalalas: number;
  vatHalalas: number;
  minOrderHalalas: number;
  minOrderRemainingHalalas: number;
  issues: GuestCartIssue[];
  canCheckout: boolean;
};

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return '00000000-0000-4000-8000-' + Math.random().toString(16).slice(2, 14).padEnd(12, '0');
}

export function emptyGuestCart(mergeId = makeUuid()): GuestCartState {
  return {
    version: GUEST_CART_VERSION,
    mergeId,
    vendorId: null,
    entries: [],
  };
}

export function normalizeExclusions(ids: string[]): string[] {
  return Array.from(new Set(ids)).sort();
}

export function sameConfiguration(a: GuestCartItemInput, b: GuestCartItemInput): boolean {
  if (
    a.productId !== b.productId ||
    a.sizeId !== b.sizeId ||
    (a.cuttingStyleId ?? null) !== (b.cuttingStyleId ?? null) ||
    (a.packaging ?? null) !== (b.packaging ?? null) ||
    (a.cookDishId ?? null) !== (b.cookDishId ?? null) ||
    a.notes.trim() !== b.notes.trim()
  ) {
    return false;
  }
  const ea = normalizeExclusions(a.exclusionItemIds);
  const eb = normalizeExclusions(b.exclusionItemIds);
  return ea.length === eb.length && ea.every((id, i) => id === eb[i]);
}

export function parseGuestCart(raw: string | null): GuestCartState {
  if (!raw) return emptyGuestCart();
  try {
    const parsed = JSON.parse(raw) as Partial<GuestCartState>;
    if (
      parsed.version !== GUEST_CART_VERSION ||
      typeof parsed.mergeId !== 'string' ||
      !Array.isArray(parsed.entries)
    ) {
      return emptyGuestCart();
    }
    const entries: GuestCartEntry[] = parsed.entries
      .filter(
        (e): e is GuestCartEntry =>
          !!e &&
          typeof e.id === 'string' &&
          typeof e.vendorId === 'string' &&
          typeof e.unitPriceSnapshot === 'number' &&
          !!e.item &&
          typeof e.item.productId === 'string' &&
          typeof e.item.sizeId === 'string' &&
          typeof e.item.quantity === 'number',
      )
      .map((e) => ({
        ...e,
        orderType:
          e.orderType === 'cooked' || e.orderType === 'adha'
            ? e.orderType
            : e.item.cookDishId
              ? 'cooked'
              : 'ready_meat',
        item: {
          productId: e.item.productId,
          sizeId: e.item.sizeId,
          cuttingStyleId: e.item.cuttingStyleId ?? null,
          packaging: e.item.packaging ?? null,
          exclusionItemIds: Array.isArray(e.item.exclusionItemIds)
            ? normalizeExclusions(e.item.exclusionItemIds)
            : [],
          cookDishId: typeof e.item.cookDishId === 'string' ? e.item.cookDishId : null,
          notes: typeof e.item.notes === 'string' ? e.item.notes.trim().slice(0, 200) : '',
          quantity: Math.max(1, Math.min(MAX_QUANTITY, Math.trunc(e.item.quantity))),
        },
      }));
    return {
      version: GUEST_CART_VERSION,
      mergeId: parsed.mergeId,
      vendorId: entries[0]?.vendorId ?? null,
      entries,
    };
  } catch {
    return emptyGuestCart();
  }
}

export function loadGuestCart(storage: Pick<Storage, 'getItem'> | null = typeof window !== 'undefined' ? window.localStorage : null): GuestCartState {
  if (!storage) return emptyGuestCart();
  return parseGuestCart(storage.getItem(GUEST_CART_STORAGE_KEY));
}

export function saveGuestCart(
  state: GuestCartState,
  storage: Pick<Storage, 'setItem' | 'removeItem'> | null = typeof window !== 'undefined' ? window.localStorage : null,
): void {
  if (!storage) return;
  if (state.entries.length === 0) {
    storage.removeItem(GUEST_CART_STORAGE_KEY);
    return;
  }
  storage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(state));
}

export function entryOrderType(entry: Pick<GuestCartEntry, 'orderType' | 'item'>): GuestOrderType {
  if (entry.orderType === 'adha') return 'adha';
  if (entry.orderType === 'cooked' || entry.item.cookDishId) return 'cooked';
  return 'ready_meat';
}

export function addGuestCartItem(
  state: GuestCartState,
  vendorId: string,
  unitPriceSnapshot: number,
  input: GuestCartItemInput,
  options: { replaceCart?: boolean; entryId?: string; orderType?: GuestOrderType } = {},
): { ok: true; state: GuestCartState } | { ok: false; code: CartErrorCode } {
  const normalized: GuestCartItemInput = {
    ...input,
    cuttingStyleId: input.cuttingStyleId ?? null,
    packaging: input.packaging ?? null,
    exclusionItemIds: normalizeExclusions(input.exclusionItemIds),
    cookDishId: input.cookDishId ?? null,
    notes: input.notes.trim().slice(0, 200),
    quantity: Math.max(1, Math.min(MAX_QUANTITY, Math.trunc(input.quantity))),
  };
  const nextOrderType: GuestOrderType =
    options.orderType === 'adha'
      ? 'adha'
      : options.orderType === 'cooked' || normalized.cookDishId
        ? 'cooked'
        : 'ready_meat';

  if (state.entries.length > 0) {
    const currentOrderType = entryOrderType(state.entries[0]);
    const mismatchCode: CartErrorCode | null =
      (currentOrderType === 'adha') !== (nextOrderType === 'adha')
        ? CartError.adhaIsolated
        : currentOrderType !== 'adha' && (currentOrderType === 'cooked') !== (nextOrderType === 'cooked')
          ? CartError.cookingIsolated
          : state.vendorId && state.vendorId !== vendorId
            ? CartError.vendorMismatch
            : null;

    if (mismatchCode) {
      if (!options.replaceCart) {
        return { ok: false, code: mismatchCode };
      }
      const fresh = emptyGuestCart();
      return {
        ok: true,
        state: {
          ...fresh,
          vendorId,
          entries: [
            {
              id: options.entryId ?? makeUuid(),
              vendorId,
              orderType: nextOrderType,
              unitPriceSnapshot,
              item: normalized,
            },
          ],
        },
      };
    }
  }

  const existingIndex = state.entries.findIndex((e) => sameConfiguration(e.item, normalized));
  if (existingIndex >= 0) {
    const entries = state.entries.map((e, i) =>
      i === existingIndex
        ? {
            ...e,
            orderType: nextOrderType,
            unitPriceSnapshot,
            item: {
              ...e.item,
              quantity: Math.min(MAX_QUANTITY, e.item.quantity + normalized.quantity),
            },
          }
        : e,
    );
    return { ok: true, state: { ...state, vendorId, entries } };
  }

  return {
    ok: true,
    state: {
      ...state,
      vendorId,
      entries: [
        ...state.entries,
        {
          id: options.entryId ?? makeUuid(),
          vendorId,
          orderType: nextOrderType,
          unitPriceSnapshot,
          item: normalized,
        },
      ],
    },
  };
}

export function updateGuestCartQuantity(
  state: GuestCartState,
  entryId: string,
  quantity: number,
): GuestCartState {
  const clamped = Math.max(1, Math.min(MAX_QUANTITY, Math.trunc(quantity)));
  return {
    ...state,
    entries: state.entries.map((e) =>
      e.id === entryId ? { ...e, item: { ...e.item, quantity: clamped } } : e,
    ),
  };
}

export function removeGuestCartItem(state: GuestCartState, entryId: string): GuestCartState {
  const entries = state.entries.filter((e) => e.id !== entryId);
  if (entries.length === 0) return emptyGuestCart();
  return {
    ...state,
    vendorId: entries[0].vendorId,
    entries,
  };
}

export function priceGuestCart(
  state: GuestCartState,
  productsMap: Record<string, Product | null | undefined>,
  settings: Pick<ClientSettings, 'minOrderHalalas' | 'deliveryFeeHalalas'> | null,
): PricedGuestCart {
  const lines: PricedGuestLine[] = [];
  const issues: GuestCartIssue[] = [];
  let vendorName: Product['vendor']['name'] | null = null;

  for (const entry of state.entries) {
    const product = productsMap[entry.item.productId] ?? null;
    const selection: ProductSelection = {
      sizeId: entry.item.sizeId,
      cutId: entry.item.cuttingStyleId,
      packaging: entry.item.packaging,
      exclusionIds: entry.item.exclusionItemIds,
      cookDishId: entry.item.cookDishId ?? null,
      quantity: entry.item.quantity,
    };
    const priced = product ? priceLine(product, selection) : null;
    const ok = priced?.ok ?? false;
    if (!vendorName && product?.vendor?.name) vendorName = product.vendor.name;

    lines.push({
      id: entry.id,
      item: entry.item,
      product,
      unitPriceHalalas: ok ? priced!.unitPrice : 0,
      totalHalalas: ok ? priced!.lineTotal : 0,
      unitPriceSnapshot: entry.unitPriceSnapshot,
      available: ok,
    });

    if (!ok) {
      issues.push({
        code: 'ITEM_UNAVAILABLE',
        lineId: entry.id,
        oldUnitPriceHalalas: null,
        newUnitPriceHalalas: null,
      });
    } else if (priced!.unitPrice !== entry.unitPriceSnapshot) {
      issues.push({
        code: 'PRICE_CHANGED',
        lineId: entry.id,
        oldUnitPriceHalalas: entry.unitPriceSnapshot,
        newUnitPriceHalalas: priced!.unitPrice,
      });
    }
  }

  const subtotalHalalas = lines.reduce((sum, l) => sum + l.totalHalalas, 0);
  const discountHalalas = 0;
  const deliveryFeeHalalas = 0;
  const totalHalalas = subtotalHalalas - discountHalalas + deliveryFeeHalalas;
  const vatHalalas = Math.floor((totalHalalas * 15 + 57) / 115);
  const minOrderHalalas = settings?.minOrderHalalas ?? 0;
  const minOrderRemainingHalalas = settings ? Math.max(0, minOrderHalalas - subtotalHalalas) : 0;

  return {
    vendorId: state.vendorId,
    vendorName,
    lines,
    subtotalHalalas,
    discountHalalas,
    deliveryFeeHalalas,
    totalHalalas,
    vatHalalas,
    minOrderHalalas,
    minOrderRemainingHalalas,
    issues,
    canCheckout: lines.length > 0 && issues.length === 0 && minOrderRemainingHalalas === 0,
  };
}
