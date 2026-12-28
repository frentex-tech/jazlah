import { Inject, Injectable } from '@nestjs/common';
import type { AnimalProduct } from '../domain/animal-product.type';
import {
  RESERVED_ANIMAL_CATALOG,
  type ReservedAnimalCatalog,
} from '../domain/ports/reserved-animal-catalog.port';
import {
  VISIT_SCHEDULE,
  type VisitSchedule,
} from '../domain/ports/visit-schedule.port';
import { assertVisitsEnabled } from './assert-visits-enabled';

/** The vendor's active carcass products with at least one size, for the register form (animals.md §4.1); a product without sizes cannot be registered. */
@Injectable()
export class ListVendorAnimalProductsUseCase {
  constructor(
    @Inject(RESERVED_ANIMAL_CATALOG)
    private readonly catalog: Pick<ReservedAnimalCatalog, 'carcassProductsOf'>,
    @Inject(VISIT_SCHEDULE)
    private readonly schedule: Pick<VisitSchedule, 'vendor'>,
  ) {}

  async execute(vendorId: string): Promise<readonly AnimalProduct[]> {
    await assertVisitsEnabled(this.schedule, vendorId);
    const products = await this.catalog.carcassProductsOf(vendorId);
    return products.filter((product) => product.sizes.length > 0);
  }
}
