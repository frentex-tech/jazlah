import { Inject, Injectable } from '@nestjs/common';
import type { SizedProduct } from '../domain/sized-product.type';
import type { SizedProductFilter } from '../domain/sized-product-filter.type';
import {
  SIZED_PRODUCT_REPOSITORY,
  type SizedProductRepository,
} from '../domain/ports/sized-product.repository.port';

/**
 * Products with their sizes and first image, of a vendor, with these ids, of one order
 * type or status, whatever their state otherwise, newest first: what a reserved animal
 * can be and is (VIS-API-2 #167). Unknown ids are left out.
 */
@Injectable()
export class ReadSizedProductsUseCase {
  constructor(
    @Inject(SIZED_PRODUCT_REPOSITORY)
    private readonly products: SizedProductRepository,
  ) {}

  execute(filter: SizedProductFilter): Promise<SizedProduct[]> {
    return this.products.list(filter);
  }
}
