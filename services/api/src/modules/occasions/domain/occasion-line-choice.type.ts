/**
 * What the customer chose for one line (contract §5.1). Cut and packaging are optional:
 * null takes the product's first cutting or packaging option, or none when it has none
 * (contract §4.1), so the simple mobile form always prices.
 */
export type OccasionLineChoice = Readonly<{
  productId: string;
  sizeId: string;
  quantity: number;
  cuttingStyleId: string | null;
  packaging: string | null;
  exclusionItemIds: readonly string[];
  /** A cook option's dish («اطبخها لي», #126; delivery only); null when not cooked. */
  cookDishId: string | null;
}>;
