import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Inject, Injectable } from '@nestjs/common';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { CATALOG_AUDIT } from '../domain/catalog-audit-actions.constants';
import type { CookOptionInput } from '../domain/cook-option-input.type';
import {
  CATALOG_VENDORS,
  type CatalogVendors,
} from '../domain/ports/catalog-vendors.port';
import {
  DISH_REPOSITORY,
  type DishRepository,
} from '../domain/ports/dish.repository.port';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../domain/ports/product.repository.port';
import { Product } from '../domain/product.entity';
import { assertDishesExist } from './assert-dishes-exist';
import { assertKitchensEnabled } from './assert-kitchens-enabled';
import { lockProduct } from './lock-product';
import type { ProductCookingView } from './product-cooking-view.type';

/**
 * An admin replaces a product's cook options, «اطبخها لي» (KIT-API-1, contract §5.4):
 * the whole list, at once whatever the product's status. Only on JAZLA's products whose
 * type is `ready_meat` or `adha` (COOKING_PLATFORM_ONLY otherwise), each dish once
 * (VALIDATION_FAILED), every dish known (NOT_FOUND; an inactive one may be set, it is
 * simply not offered). FEATURE_DISABLED while kitchens are off.
 *
 * One transaction that first locks the product row (lockProduct); audited
 * `catalog.product.cooking_updated`. The public catalog cache is forgotten after the
 * commit (`replaceCookOptions` is wrapped by invalidateAfterWrites).
 */
@Injectable()
export class ReplaceProductCookingUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(DISH_REPOSITORY) private readonly dishes: DishRepository,
    @Inject(CATALOG_VENDORS) private readonly vendors: CatalogVendors,
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
  ) {}

  async execute(
    input: Readonly<{
      actorId: string;
      productId: string;
      cookOptions: readonly CookOptionInput[];
    }>,
  ): Promise<ProductCookingView> {
    await assertKitchensEnabled(this.flags);
    const platformId = await this.vendors.platformVendorId();
    await this.transactions.run(async () => {
      const live = await lockProduct(input.productId, null, this.products);
      if (live.vendorId !== platformId) {
        throw new AppError(ErrorCode.COOKING_PLATFORM_ONLY);
      }
      Product.assertCookOptions(live.orderType, input.cookOptions);
      await assertDishesExist(
        input.cookOptions.map((option) => option.dishId),
        this.dishes,
        (index) => `cookOptions.${index}.dishId`,
      );
      await this.products.replaceCookOptions(live.id, input.cookOptions);
      await this.audit.write({
        actorId: input.actorId,
        ...CATALOG_AUDIT.cookingUpdated,
        entityId: live.id,
      });
    });
    return {
      productId: input.productId,
      cookOptions: await this.products.findCookOptions(input.productId),
    };
  }
}
