import type { AnimalProduct } from '../animal-product.type';

export const RESERVED_ANIMAL_CATALOG = Symbol('RESERVED_ANIMAL_CATALOG');

/** The products animals are (the catalog and media modules). */
export interface ReservedAnimalCatalog {
  /** The vendor's active carcass products with their sizes, in the catalog's order (the register form and its check). */
  carcassProductsOf(vendorId: string): Promise<readonly AnimalProduct[]>;
  /** Each product by id, whatever its state now; unknown ids are left out. */
  productsOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, AnimalProduct>>;
}
