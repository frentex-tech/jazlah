import { Inject, Injectable } from '@nestjs/common';
import type { AnimalProduct } from '../domain/animal-product.type';
import {
  RESERVED_ANIMAL_CATALOG,
  type ReservedAnimalCatalog,
} from '../domain/ports/reserved-animal-catalog.port';

/** The vendor's active carcass products and their sizes, for the register form (animals.md §4.1). */
@Injectable()
export class ListVendorAnimalProductsUseCase {
  constructor(
    @Inject(RESERVED_ANIMAL_CATALOG)
    private readonly catalog: Pick<ReservedAnimalCatalog, 'carcassProductsOf'>,
  ) {}

  execute(vendorId: string): Promise<readonly AnimalProduct[]> {
    return this.catalog.carcassProductsOf(vendorId);
  }
}
