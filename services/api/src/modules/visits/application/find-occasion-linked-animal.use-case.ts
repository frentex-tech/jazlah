import { Inject, Injectable } from '@nestjs/common';
import type {
  OccasionLinkedAnimal,
  OccasionLinkedAnimals,
} from '@modules/occasions';
import { formatAnimalNumber } from '../domain/format-animal-number';
import {
  RESERVED_ANIMAL_CATALOG,
  type ReservedAnimalCatalog,
} from '../domain/ports/reserved-animal-catalog.port';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';

/**
 * The animal linked to an occasion request with its product and size names (animals.md
 * §4.4), for the occasions module's views, quote and payments (`OCCASION_LINKED_ANIMALS`).
 * Reads only. A product or size the animal refers to always exists (foreign keys).
 */
@Injectable()
export class FindOccasionLinkedAnimalUseCase implements OccasionLinkedAnimals {
  constructor(
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<
      ReservedAnimalRepository,
      'findByOccasionRequestId'
    >,
    @Inject(RESERVED_ANIMAL_CATALOG)
    private readonly catalog: Pick<ReservedAnimalCatalog, 'productsOf'>,
  ) {}

  async findForRequest(
    requestId: string,
  ): Promise<OccasionLinkedAnimal | null> {
    const animal = await this.animals.findByOccasionRequestId(requestId);
    if (animal === null) return null;
    const product = (await this.catalog.productsOf([animal.productId])).get(
      animal.productId,
    );
    const size = product?.sizes.find((s) => s.id === animal.sizeId);
    if (product === undefined || size === undefined)
      throw new RangeError(
        `Animal ${animal.id} refers to a missing product or size`,
      );
    return {
      id: animal.id,
      number: formatAnimalNumber(animal.number),
      product: {
        id: product.id,
        name: product.name,
        imageUrl: product.imageUrl,
      },
      size: {
        id: size.id,
        name: size.name,
        approxWeightGrams: size.approxWeightGrams,
        tag: size.tag,
      },
      tagNumber: animal.tagNumber,
      agreedPrice: animal.agreedPrice,
      deposit: animal.deposit,
      visitFeeCredit: animal.visitFeeCredit,
    };
  }
}
