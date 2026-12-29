import type { ProductOrderType } from './product-order-type.type';
import type { ProductStatus } from './product-status.type';

/** Which products to read with their sizes: those matching every filter given. */
export type SizedProductFilter = Readonly<{
  vendorId?: string | undefined;
  productIds?: readonly string[] | undefined;
  orderType?: ProductOrderType | undefined;
  status?: ProductStatus | undefined;
}>;
