import type { AnimalProduct } from '../animal-product.type';
import type { ReservedAnimalCatalog } from '../ports/reserved-animal-catalog.port';

/** ReservedAnimalCatalog over fixed products (unit tests only): `carcass` by vendor id are the active carcass ones; `all` holds every product. */
export class FixedReservedAnimalCatalog implements ReservedAnimalCatalog {
  readonly carcass = new Map<string, AnimalProduct[]>();
  readonly all: AnimalProduct[] = [];

  carcassProductsOf(vendorId: string): Promise<readonly AnimalProduct[]> {
    return Promise.resolve(this.carcass.get(vendorId) ?? []);
  }

  productsOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, AnimalProduct>> {
    return Promise.resolve(
      new Map(this.all.filter((p) => ids.includes(p.id)).map((p) => [p.id, p])),
    );
  }
}
