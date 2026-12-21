import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  GetPublicProductUseCase,
  ListPublicCategoriesUseCase,
} from '@modules/catalog';
import { VendorDirectory } from '@modules/vendors';
import type { CmsLinkColumns } from './cms-link-columns.type';

/**
 * Whether a banner's or pop-up's link opens something a customer can see, as story links:
 * a published product, an active category or an existing store. Otherwise
 * VALIDATION_FAILED on `link.id` (`notFound`).
 */
@Injectable()
export class CmsLinkTargets {
  constructor(
    private readonly products: GetPublicProductUseCase,
    private readonly categories: ListPublicCategoriesUseCase,
    private readonly vendors: VendorDirectory,
  ) {}

  async assert(link: Partial<CmsLinkColumns>): Promise<void> {
    const { linkKind: kind, linkId: id } = link;
    if (id == null || kind == null || (await this.exists(kind, id))) return;
    throw new AppError(ErrorCode.VALIDATION_FAILED, {
      details: [{ field: 'link.id', constraints: ['notFound'] }],
    });
  }

  private async exists(kind: string, id: string): Promise<boolean> {
    if (kind === 'store') return (await this.vendors.cardsOf([id])).has(id);
    if (kind === 'category') {
      return (await this.categories.execute()).some(
        (category) => category.item.id === id,
      );
    }
    try {
      await this.products.execute(id);
      return true;
    } catch (error) {
      if (error instanceof AppError && error.code === ErrorCode.NOT_FOUND)
        return false;
      throw error;
    }
  }
}
