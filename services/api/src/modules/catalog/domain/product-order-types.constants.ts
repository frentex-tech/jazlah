import type { ProductOrderType } from './product-order-type.type';

/** Every product order type (KIT-API-1), for validation and the API document. */
export const PRODUCT_ORDER_TYPES = [
  'ready_meat',
  'cooked',
  'adha',
] as const satisfies readonly ProductOrderType[];
