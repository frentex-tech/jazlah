import type { LineChoice } from '../domain/line-choice.type';
import type { CartItemInputDto } from './dto/cart-item-input.dto';

/** A product line as the client sent it, as the cart names it: nulls for what was left out, "without" items each once and sorted. */
export function toLineChoice(item: CartItemInputDto): LineChoice {
  return {
    productId: item.productId,
    sizeId: item.sizeId,
    cuttingStyleId: item.cuttingStyleId ?? null,
    packaging: item.packaging ?? null,
    exclusionItemIds: [...new Set(item.exclusionItemIds ?? [])].sort(),
    notes: item.notes ?? null,
    cookDishId: item.cookDishId ?? null,
  };
}
