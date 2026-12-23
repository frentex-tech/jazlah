/**
 * Why a line can't be priced, by the catalog's names (`PRICE_LINE_ERRORS`), each answered
 * with the error code of the same name and `details.lineIndex`: PRODUCT_UNAVAILABLE and
 * SIZE_UNAVAILABLE (409), OPTION_NOT_IN_PRODUCT and INCOMPATIBLE_CUTTING_PACKAGING (422).
 */
export const OCCASION_LINE_REFUSALS = [
  'PRODUCT_UNAVAILABLE',
  'SIZE_UNAVAILABLE',
  'OPTION_NOT_IN_PRODUCT',
  'INCOMPATIBLE_CUTTING_PACKAGING',
] as const;
