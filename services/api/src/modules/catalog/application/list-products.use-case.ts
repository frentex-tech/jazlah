import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import {
  CATALOG_MEDIA,
  type CatalogMedia,
} from '../domain/ports/catalog-media.port';
import {
  CATALOG_VENDORS,
  type CatalogVendors,
} from '../domain/ports/catalog-vendors.port';
import {
  PRODUCT_RATINGS,
  type ProductRatings,
} from '../domain/ports/product-ratings.port';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../domain/ports/product.repository.port';
import type { ProductListFilter } from '../domain/product-list-filter.type';
import type { ProductCard } from './product-card.type';
import type { ProductReadScope } from './product-read-scope.type';
import { toProductCards } from './to-product-cards';

/**
 * Products, optionally filtered: a vendor's own (its id from the token replaces any
 * vendor filter), newest first, or any vendor's (admins). The admins' list follows the
 * categories' display order; with status pending_review it is the review queue and
 * stays newest first.
 */
@Injectable()
export class ListProductsUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(CATALOG_MEDIA) private readonly media: CatalogMedia,
    @Inject(CATALOG_VENDORS) private readonly vendors: CatalogVendors,
    @Inject(PRODUCT_RATINGS) private readonly ratings: ProductRatings,
  ) {}

  async execute(
    scope: ProductReadScope,
    filter: ProductListFilter,
    page: PageRequest,
  ): Promise<Page<ProductCard>> {
    const scoped: ProductListFilter =
      scope.kind === 'vendor'
        ? { ...filter, vendorId: scope.vendorId }
        : {
            ...filter,
            order: filter.status === 'pending_review' ? 'newest' : 'category',
          };
    return toProductCards(
      await this.products.list(scoped, page),
      this.media,
      this.vendors,
      this.ratings,
      null,
    );
  }
}
