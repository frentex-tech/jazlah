import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  GetPublicProductUseCase,
  ListPublicCategoriesUseCase,
} from '@modules/catalog';
import type { CampaignLink } from '../domain/campaign-link.type';
import type { CampaignLinks } from '../domain/ports/campaign-links.port';

/** `CampaignLinks` on the catalog's public reads, as story links: a hidden product or category is not linkable. */
@Injectable()
export class CatalogCampaignLinks implements CampaignLinks {
  constructor(
    private readonly products: GetPublicProductUseCase,
    private readonly categories: ListPublicCategoriesUseCase,
  ) {}

  async exists(link: CampaignLink): Promise<boolean> {
    if (link.kind === 'category') {
      return (await this.categories.execute()).some(
        (category) => category.item.id === link.id,
      );
    }
    try {
      await this.products.execute(link.id);
      return true;
    } catch (error) {
      if (error instanceof AppError && error.code === ErrorCode.NOT_FOUND)
        return false;
      throw error;
    }
  }
}
