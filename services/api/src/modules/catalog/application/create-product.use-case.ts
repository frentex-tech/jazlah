import { Inject, Injectable } from '@nestjs/common';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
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
import type { ProductContentInput } from '../domain/product-content-input.type';
import type { ProductFulfilment } from '../domain/product-fulfilment.type';
import {
  DISH_REPOSITORY,
  type DishRepository,
} from '../domain/ports/dish.repository.port';
import { assertAdhaEnabled } from './assert-adha-enabled';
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
 * transaction: the product, its options and its lowest price. Its order type, left out
 * `ready_meat` (Product.withOrderType), follows Product.assertOrderType (`cooked` only
 * for JAZLA, with a dish that exists) and a `cooked` one is delivered only
 * (Product.assertFulfilment: refused, never forced). An `adha` one is FEATURE_DISABLED
 * while the adha flag is off and needs a cutting option (#131).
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
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
  ) {}

  async execute(
    input: Readonly<{
      scope: ProductWriteScope;
      actorId: string;
      fulfilment: ProductFulfilment;
      content: ProductContentInput;
    }>,
  ): Promise<ProductView> {
    const content = Product.withOrderType(input.content, null);
    Product.assertNoRepeats(content);
    await assertAdhaEnabled(content.orderType, this.flags);
    Product.assertOrderType(content, input.scope.kind === 'platform');
    Product.assertFulfilment(content.orderType, input.fulfilment);
    const vendorId = await resolveVendorId(input.scope, this.vendors);
    Product.assertOwnSizes(content, null);
    await assertProductContent(
      content,
      this.lists,
      this.media,
      input.actorId,
      [],
    );
    await assertDishesExist(
      content.dishId === null ? [] : [content.dishId],
      this.dishes,
      () => 'dishId',
    );
    const product = await this.transactions.run(() =>
      this.products.create({
        vendorId,
        fulfilment: input.fulfilment,
        content,
      }),
    );
    return toProductView(product, null, this.media);
  }
}
