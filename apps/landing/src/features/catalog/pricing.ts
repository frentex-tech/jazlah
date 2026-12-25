import type { Product } from '@/catalog';

export const PriceError = {
  productUnavailable: 'PRODUCT_UNAVAILABLE',
  sizeUnavailable: 'SIZE_UNAVAILABLE',
  cutPackagingIncompatible: 'INCOMPATIBLE_CUTTING_PACKAGING',
  optionNotInProduct: 'OPTION_NOT_IN_PRODUCT',
  optionRequired: 'OPTION_REQUIRED',
} as const;

export type PriceErrorCode = (typeof PriceError)[keyof typeof PriceError];

export type PriceKind = 'size' | 'cut' | 'packaging' | 'cook';

export type PriceComponent = {
  kind: PriceKind;
  optionId: string;
  halalas: number;
};

export type PriceLineResult = {
  unitPrice: number;
  lineTotal: number;
  breakdown: PriceComponent[];
  errors: PriceErrorCode[];
  ok: boolean;
  onlyMissingChoice: boolean;
};

export type PackagingCode = Product['packagings'][number]['packaging'];

export type ProductSelection = {
  sizeId: string | null;
  cutId: string | null;
  packaging: PackagingCode | null;
  exclusionIds: string[];
  cookDishId?: string | null;
  quantity: number;
};

export const MAX_QUANTITY = 99;

export function incompatibleMap(product: Pick<Product, 'incompatiblePairs'>): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const pair of product.incompatiblePairs ?? []) {
    let set = map.get(pair.packaging);
    if (!set) {
      set = new Set<string>();
      map.set(pair.packaging, set);
    }
    set.add(pair.cuttingStyleId);
  }
  return map;
}

export function isCompatible(
  product: Pick<Product, 'incompatiblePairs'>,
  cutId: string | null,
  packaging: PackagingCode | null,
): boolean {
  if (!cutId || !packaging) return true;
  return !incompatibleMap(product).get(packaging)?.has(cutId);
}

/** Default size if available, else first available size; nothing else is pre-picked. */
export function initialSelection(product: Pick<Product, 'sizes' | 'defaultSizeId'>): ProductSelection {
  const available = product.sizes.filter((s) => s.isAvailable);
  const preferred = product.defaultSizeId
    ? available.find((s) => s.id === product.defaultSizeId)
    : undefined;
  return {
    sizeId: (preferred ?? available[0])?.id ?? null,
    cutId: null,
    packaging: null,
    exclusionIds: [],
    cookDishId: null,
    quantity: 1,
  };
}

export function withSize(s: ProductSelection, sizeId: string): ProductSelection {
  return { ...s, sizeId };
}

/** Choosing a cut drops a packaging that does not go with it. */
export function withCut(
  product: Pick<Product, 'incompatiblePairs'>,
  s: ProductSelection,
  cutId: string,
): ProductSelection {
  return {
    ...s,
    cutId,
    packaging: isCompatible(product, cutId, s.packaging) ? s.packaging : null,
  };
}

/** An incompatible packaging cannot be chosen: selection stays as it was. */
export function withPackaging(
  product: Pick<Product, 'incompatiblePairs'>,
  s: ProductSelection,
  packaging: PackagingCode | null,
): ProductSelection {
  if (packaging !== null && !isCompatible(product, s.cutId, packaging)) return s;
  return { ...s, packaging };
}

export function toggleExclusion(s: ProductSelection, exclusionId: string): ProductSelection {
  const has = s.exclusionIds.includes(exclusionId);
  const next = has
    ? s.exclusionIds.filter((id) => id !== exclusionId)
    : [...s.exclusionIds, exclusionId].sort();
  return { ...s, exclusionIds: next };
}

export function withQuantity(s: ProductSelection, quantity: number): ProductSelection {
  const clamped = Math.max(1, Math.min(MAX_QUANTITY, Math.trunc(quantity)));
  return { ...s, quantity: clamped };
}

export function withCook(s: ProductSelection, cookDishId: string | null): ProductSelection {
  return { ...s, cookDishId };
}

/**
 * Exact port of apps/mobile/lib/features/product/domain/price.dart:
 * unit = size + cut extra + packaging extra, line = unit * quantity, VAT included, exclusions free.
 */
export function priceLine(product: Product, selection: ProductSelection): PriceLineResult {
  const errors = new Set<PriceErrorCode>();

  if (!product.isAvailable) errors.add(PriceError.productUnavailable);

  const size = selection.sizeId
    ? product.sizes.find((o) => o.id === selection.sizeId)
    : undefined;
  if (!selection.sizeId || !size) errors.add(PriceError.optionNotInProduct);
  if (size && !size.isAvailable) errors.add(PriceError.sizeUnavailable);

  const cut = selection.cutId
    ? product.cuttings.find((o) => o.cuttingStyleId === selection.cutId)
    : undefined;
  if (selection.cutId && !cut) errors.add(PriceError.optionNotInProduct);

  const packaging = selection.packaging
    ? product.packagings.find((o) => o.packaging === selection.packaging)
    : undefined;
  if (selection.packaging && !packaging) errors.add(PriceError.optionNotInProduct);

  const cook = selection.cookDishId
    ? (product.cookOptions ?? []).find((o) => o.dishId === selection.cookDishId)
    : undefined;
  if (selection.cookDishId && !cook) errors.add(PriceError.optionNotInProduct);

  for (const id of selection.exclusionIds) {
    if (!product.exclusions.some((e) => e.id === id)) {
      errors.add(PriceError.optionNotInProduct);
    }
  }

  if (!isCompatible(product, selection.cutId, selection.packaging)) {
    errors.add(PriceError.cutPackagingIncompatible);
  }

  if (errors.size === 0 && product.cuttings.length > 0 && !selection.cutId) {
    errors.add(PriceError.optionRequired);
  }

  const list = Array.from(errors);
  if (list.some((e) => e !== PriceError.optionRequired)) {
    return {
      unitPrice: 0,
      lineTotal: 0,
      breakdown: [],
      errors: list,
      ok: false,
      onlyMissingChoice: false,
    };
  }

  const breakdown: PriceComponent[] = [];
  if (size) breakdown.push({ kind: 'size', optionId: size.id, halalas: size.priceHalalas });
  if (cut) breakdown.push({ kind: 'cut', optionId: cut.cuttingStyleId, halalas: cut.extraPriceHalalas });
  if (packaging) breakdown.push({ kind: 'packaging', optionId: packaging.packaging, halalas: packaging.extraPriceHalalas });
  if (cook) breakdown.push({ kind: 'cook', optionId: cook.dishId, halalas: cook.extraPriceHalalas });

  const unitPrice = breakdown.reduce((sum, c) => sum + c.halalas, 0);
  const qty = Math.max(1, Math.min(MAX_QUANTITY, Math.trunc(selection.quantity)));

  return {
    unitPrice,
    lineTotal: unitPrice * qty,
    breakdown,
    errors: list,
    ok: list.length === 0,
    onlyMissingChoice: list.length === 1 && list[0] === PriceError.optionRequired,
  };
}
