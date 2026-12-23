import { Inject, Injectable } from '@nestjs/common';
import type { AdhaProduct } from '../domain/adha-product.type';
import type { AdhaProductFilter } from '../domain/adha-product-filter.type';
import {
  ADHA_PRODUCT_REPOSITORY,
  type AdhaProductRepository,
} from '../domain/ports/adha-product.repository.port';

/**
 * The Eid al-Adha products (order type `adha`) of a vendor, with these ids, or every one,
 * whatever their state (`isVisible` says whether the public sees them), with their meat
 * type and cuts: the season's day picker, board and slaughter list (ADH-API-1 #131).
 */
@Injectable()
export class ReadAdhaProductsUseCase {
  constructor(
    @Inject(ADHA_PRODUCT_REPOSITORY)
    private readonly products: AdhaProductRepository,
  ) {}

  execute(filter: AdhaProductFilter = {}): Promise<AdhaProduct[]> {
    return this.products.list(filter);
  }
}
