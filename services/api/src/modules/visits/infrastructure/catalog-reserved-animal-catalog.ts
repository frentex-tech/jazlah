import { Inject, Injectable } from '@nestjs/common';
import type { LocalizedText } from '@common/i18n/localized-text.type';
import { ReadSizedProductsUseCase, type SizedProduct } from '@modules/catalog';
import { MediaService } from '@modules/media';
import type { AnimalProduct } from '../domain/animal-product.type';
import type { ReservedAnimalCatalog } from '../domain/ports/reserved-animal-catalog.port';

/**
 * The catalog has no `carcass` product type (products are `ready_meat`, `cooked` or
 * `adha`): the "carcass products" of animals.md §3.2/§4.1 are a vendor's published
 * `ready_meat` products in a category an admin marked as whole animals (#1068, P5U-3),
 * so minced meat and cuts never show. "Active" (§4.1, #1061) also means switched on: only
 * the product's switched-on sizes are offered.
 */
const ANIMAL_ORDER_TYPE = 'ready_meat';

/**
 * `ReservedAnimalCatalog` on catalog's `ReadSizedProductsUseCase` and the first image's
 * public URL (`MediaService`). ASSUMPTION: sizes have no name (contract §3.1 shows one):
 * a size is named by its tag, or else by its approximate weight in kg.
 */
@Injectable()
export class CatalogReservedAnimalCatalog implements ReservedAnimalCatalog {
  constructor(
    @Inject(ReadSizedProductsUseCase)
    private readonly products: Pick<ReadSizedProductsUseCase, 'execute'>,
    @Inject(MediaService)
    private readonly media: Pick<MediaService, 'getPublicUrls'>,
  ) {}

  async carcassProductsOf(vendorId: string): Promise<readonly AnimalProduct[]> {
    const products = await this.products.execute({
      vendorId,
      orderType: ANIMAL_ORDER_TYPE,
      status: 'published',
    });
    return this.withImages(
      products
        .filter((p) => p.isAvailable && p.isWholeAnimal)
        .map((p) => ({ ...p, sizes: p.sizes.filter((s) => s.isAvailable) })),
    );
  }

  async productsOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, AnimalProduct>> {
    const products = await this.withImages(
      await this.products.execute({ productIds: [...new Set(ids)] }),
    );
    return new Map(products.map((p) => [p.id, p]));
  }

  private async withImages(
    products: readonly SizedProduct[],
  ): Promise<AnimalProduct[]> {
    const urls = await this.media.getPublicUrls(
      products.flatMap((p) => p.coverMediaId ?? []),
    );
    return products.map((p) => ({
      id: p.id,
      name: p.name,
      imageUrl:
        p.coverMediaId === null ? null : (urls.get(p.coverMediaId) ?? null),
      sizes: p.sizes.map((size) => ({
        id: size.id,
        name: size.tag ?? weightName(size.approxWeightGrams),
        approxWeightGrams: size.approxWeightGrams,
        tag: size.tag,
      })),
    }));
  }
}

/** "38.5 كجم" / "38.5 kg" from grams (a weight, not an amount). */
function weightName(grams: number): LocalizedText {
  const kg = String(grams / 1000);
  return { ar: `${kg} كجم`, en: `${kg} kg` };
}
