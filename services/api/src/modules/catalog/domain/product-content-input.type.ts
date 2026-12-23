import type { ProductContent } from './product-content.type';

/**
 * A product's content as a create or edit sends it: `orderType` and `dishId` may be left
 * out (undefined), resolved by Product.withOrderType (older dashboards and vendor apps
 * do not send them, and an edit without them keeps the product's).
 */
export type ProductContentInput = Omit<ProductContent, 'orderType' | 'dishId'> &
  Partial<Pick<ProductContent, 'orderType' | 'dishId'>>;
