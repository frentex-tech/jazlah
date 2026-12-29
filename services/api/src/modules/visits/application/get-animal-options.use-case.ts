import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { GetPublicProductUseCase } from '@modules/catalog';
import { SchedulingService } from '@modules/scheduling';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import type { AnimalOptionsView } from './animal-options-view.type';
import type { CustomerAnimalRef } from './customer-animal-ref.type';
import { customerAnimalIn } from './customer-animal-in';

/**
 * The cut, packaging, exclusion and fulfilment choices of the animal's product and its
 * vendor's pickup point (animals.md §4.3, B8), only while `deposit_paid`. ASSUMPTION: a
 * product the public can no longer see (unpublished, store suspended) is
 * PRODUCT_UNAVAILABLE, as the cart refuses it; the contract is silent. Reads only.
 */
@Injectable()
export class GetAnimalOptionsUseCase {
  constructor(
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<ReservedAnimalRepository, 'findForUser'>,
    @Inject(GetPublicProductUseCase)
    private readonly products: Pick<GetPublicProductUseCase, 'execute'>,
    @Inject(SchedulingService)
    private readonly scheduling: Pick<SchedulingService, 'pickupTerms'>,
  ) {}

  async execute(input: CustomerAnimalRef): Promise<AnimalOptionsView> {
    const animal = customerAnimalIn(
      await this.animals.findForUser(input.animalId, input.userId),
      input.userId,
      ['deposit_paid'],
    );
    const [view, pickup] = await Promise.all([
      this.products.execute(animal.productId).catch((error: unknown) => {
        if (error instanceof AppError && error.code === ErrorCode.NOT_FOUND)
          throw new AppError(ErrorCode.PRODUCT_UNAVAILABLE, { cause: error });
        throw error;
      }),
      this.scheduling.pickupTerms(animal.vendorId),
    ]);
    return { product: view.product, pickup };
  }
}
