import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  GetPublicProductUseCase,
  type PublicProductView,
} from '@modules/catalog';
import type { OccasionPublicProducts } from '../domain/ports/occasion-public-products.port';

/** `OccasionPublicProducts` on the catalog's public product (`GetPublicProductUseCase`); its NOT_FOUND is null. */
@Injectable()
export class CatalogOccasionPublicProducts implements OccasionPublicProducts<PublicProductView> {
  constructor(
    @Inject(GetPublicProductUseCase)
    private readonly products: Pick<GetPublicProductUseCase, 'execute'>,
  ) {}

  async visible(productId: string): Promise<PublicProductView | null> {
    try {
      return await this.products.execute(productId);
    } catch (error) {
      if (error instanceof AppError && error.code === ErrorCode.NOT_FOUND) {
        return null;
      }
      throw error;
    }
  }
}
