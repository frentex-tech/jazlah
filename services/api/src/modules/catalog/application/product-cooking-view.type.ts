import type { AdminCookOption } from '../domain/admin-cook-option.type';

/** A product's cook options as admins read and set them (KIT-API-1). */
export type ProductCookingView = Readonly<{
  productId: string;
  cookOptions: readonly AdminCookOption[];
}>;
