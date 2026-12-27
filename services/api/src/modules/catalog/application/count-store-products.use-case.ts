import { Inject, Injectable } from '@nestjs/common';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../domain/ports/product.repository.port';
/** Counts for a vendor's dashboard, using the public page's visibility rules. */
@Injectable()
export class CountStoreProductsUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
  ) {}
  execute(vendorId: string) {
    return this.products.storeCounts(vendorId);
  }
}
