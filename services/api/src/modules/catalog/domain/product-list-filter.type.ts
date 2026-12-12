import type { ProductStatus } from './product-status.type';

/**
 * A vendor's or an admin's product list: optionally one vendor, one status, one category
 * and a text the names must contain (as the public search: PublicProductFilter).
 *
 * `order`: `newest` (the default) is newest first; `category` follows the categories'
 * display order (`sortOrder`, then the category's id for two with the same number), newest
 * first inside one category.
 */
export type ProductListFilter = Readonly<{
  vendorId?: string;
  status?: ProductStatus;
  categoryId?: string;
  text?: string;
  order?: 'newest' | 'category';
}>;
