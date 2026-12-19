import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { GetPublicProductUseCase } from '@modules/catalog';
import type { StoryLinks } from '../domain/ports/story-links.port';

/** `StoryLinks` on the catalog's public product read: a hidden product is not linkable. */
@Injectable()
export class CatalogStoryLinks implements StoryLinks {
  constructor(private readonly products: GetPublicProductUseCase) {}

  async publishedProductVendorOf(productId: string): Promise<string | null> {
    try {
      return (await this.products.execute(productId)).product.vendorId;
    } catch (error) {
      if (error instanceof AppError && error.code === ErrorCode.NOT_FOUND)
        return null;
      throw error;
    }
  }
}
