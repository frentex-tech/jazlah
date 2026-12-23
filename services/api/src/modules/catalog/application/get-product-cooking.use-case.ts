import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Inject, Injectable } from '@nestjs/common';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../domain/ports/product.repository.port';
import { assertKitchensEnabled } from './assert-kitchens-enabled';
import type { ProductCookingView } from './product-cooking-view.type';

/**
 * A product's cook options for admins (KIT-API-1, contract §5.4): every one, whether its
 * dish is active or not. FEATURE_DISABLED while kitchens are off, NOT_FOUND for no such
 * product (any vendor's: another vendor's has none, and setting them is refused).
 */
@Injectable()
export class GetProductCookingUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
  ) {}

  async execute(productId: string): Promise<ProductCookingView> {
    await assertKitchensEnabled(this.flags);
    const product = await this.products.findDetails(productId, null);
    if (product === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return {
      productId: product.id,
      cookOptions: await this.products.findCookOptions(product.id),
    };
  }
}
