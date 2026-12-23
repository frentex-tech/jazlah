import { Inject, Injectable } from '@nestjs/common';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../domain/ports/product.repository.port';
import {
  REFERENCE_LIST_REPOSITORY,
  type ReferenceListRepository,
} from '../domain/ports/reference-list.repository.port';
import type { CatalogName } from './catalog-name.type';

/**
 * The names of these products, categories or cutting styles, whatever their state now
 * (unpublished, unavailable, inactive, of a suspended vendor): what an existing link is
 * called (the CMS link picker, QA G-1), the cuts a saved Eid al-Adha day offers.
 * Unknown ids are left out.
 */
@Injectable()
export class ReadCatalogNamesUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(REFERENCE_LIST_REPOSITORY)
    private readonly lists: ReferenceListRepository,
  ) {}

  async execute(
    kind: 'product' | 'category' | 'cutting_style',
    ids: readonly string[],
  ): Promise<CatalogName[]> {
    if (kind !== 'product') {
      const list = kind === 'category' ? 'categories' : 'cutting_styles';
      return (await this.lists.findByIds(list, ids)).map((item) => ({
        id: item.id,
        name: item.name,
        vendorId: null,
      }));
    }
    return (await this.products.findSummaries(ids)).map((product) => ({
      id: product.id,
      name: product.name,
      vendorId: product.vendorId,
    }));
  }
}
