import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  GetPublicProductUseCase,
  type PublicProductView,
} from '@modules/catalog';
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
    @Inject(GetPublicProductUseCase)
    private readonly products: Pick<GetPublicProductUseCase, 'execute'>,
  ) {}

  async execute(): Promise<PublicProductView[]> {
    const { productIds } = await this.settings.get();
    const found = await Promise.all(
      productIds.map((id) => this.findPublic(id)),
    );
    return found.filter((view): view is PublicProductView => view !== null);
  }

  private async findPublic(id: string): Promise<PublicProductView | null> {
    try {
      return await this.products.execute(id);
    } catch (error) {
      if (error instanceof AppError && error.code === ErrorCode.NOT_FOUND) {
        return null;
      }
      throw error;
    }
  }
}
