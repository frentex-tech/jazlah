import { Inject, Injectable } from '@nestjs/common';
import type { PublicProductView } from '@modules/catalog';
import {
  OCCASION_PUBLIC_PRODUCTS,
  type OccasionPublicProducts,
} from '../domain/ports/occasion-public-products.port';
import {
  OCCASION_SETTINGS,
  type OccasionSettingsRepository,
} from '../domain/ports/occasion-settings.repository.port';

/**
 * The products a request can ask for (contract §5.1): those in the settings'
 * `productIds`, in that order, as the public sees them; one the public can't see now
 * (unpublished, vendor suspended, deleted) is left out. Empty while `productIds` is.
 */
@Injectable()
export class ListOccasionProductsUseCase {
  constructor(
    @Inject(OCCASION_SETTINGS)
    private readonly settings: Pick<OccasionSettingsRepository, 'get'>,
    @Inject(OCCASION_PUBLIC_PRODUCTS)
    private readonly products: OccasionPublicProducts<PublicProductView>,
  ) {}

  async execute(): Promise<PublicProductView[]> {
    const { productIds } = await this.settings.get();
    const found = await Promise.all(
      productIds.map((id) => this.products.visible(id)),
    );
    return found.filter((view): view is PublicProductView => view !== null);
  }
}
