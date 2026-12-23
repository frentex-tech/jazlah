import { Inject, Injectable } from '@nestjs/common';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  CATALOG_MEDIA,
  type CatalogMedia,
} from '../domain/ports/catalog-media.port';
import {
  CATALOG_VENDORS,
  type CatalogVendors,
} from '../domain/ports/catalog-vendors.port';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../domain/ports/product.repository.port';
import {
  REFERENCE_LIST_REPOSITORY,
  type ReferenceListRepository,
} from '../domain/ports/reference-list.repository.port';
import { Product } from '../domain/product.entity';
import type { ProductContent } from '../domain/product-content.type';
import type { ProductFulfilment } from '../domain/product-fulfilment.type';
import {
  DISH_REPOSITORY,
  type DishRepository,
} from '../domain/ports/dish.repository.port';
import { assertDishesExist } from './assert-dishes-exist';
import { assertProductContent } from './assert-product-content';
import type { ProductView } from './product-view.type';
import type { ProductWriteScope } from './product-write-scope.type';
import { resolveVendorId } from './resolve-vendor-id';
import { toProductView } from './to-product-view';

/**
 * A vendor (or an admin, for JAZLA) creates a draft product (FR-VND-03, FR-ADM-02). A
 * draft may be incomplete: the submission rules apply when it is submitted or published.
 * What it refers to is checked (assertProductContent); sizes are new (no ids). One
 * transaction: the product, its options and its lowest price. Its order type follows
 * Product.assertOrderType (`cooked` only for JAZLA, with a dish that exists, and then
 * delivered only).
 */
@Injectable()
export class CreateProductUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(REFERENCE_LIST_REPOSITORY)
    private readonly lists: ReferenceListRepository,
    @Inject(CATALOG_MEDIA) private readonly media: CatalogMedia,
    @Inject(CATALOG_VENDORS) private readonly vendors: CatalogVendors,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(DISH_REPOSITORY) private readonly dishes: DishRepository,
  ) {}

  async execute(
    input: Readonly<{
      scope: ProductWriteScope;
      actorId: string;
      fulfilment: ProductFulfilment;
      content: ProductContent;
    }>,
  ): Promise<ProductView> {
    Product.assertNoRepeats(input.content);
    Product.assertOrderType(input.content, input.scope.kind === 'platform');
    const vendorId = await resolveVendorId(input.scope, this.vendors);
    Product.assertOwnSizes(input.content, null);
    await assertProductContent(
      input.content,
      this.lists,
      this.media,
      input.actorId,
      [],
    );
    await assertDishesExist(
      input.content.dishId === null ? [] : [input.content.dishId],
      this.dishes,
    );
    const product = await this.transactions.run(() =>
      this.products.create({
        vendorId,
        // A cooked dish is delivered only (KIT-API-1, contract §5.4).
        fulfilment:
          input.content.orderType === 'cooked' ? 'delivery' : input.fulfilment,
        content: input.content,
      }),
    );
    return toProductView(product, null, this.media);
  }
}
