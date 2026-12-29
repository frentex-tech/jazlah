import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import type { CustomerAnimalRef } from './customer-animal-ref.type';
import { loadOneAnimalView } from './load-one-animal-view';
import { ReservedAnimalViewLoader } from './reserved-animal-view-loader';
import type { ReservedAnimalView } from './reserved-animal-view.type';

/** One of the customer's animals (animals.md §4.2); NOT_FOUND for another customer's. */
@Injectable()
export class GetMyReservedAnimalUseCase {
  constructor(
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<ReservedAnimalRepository, 'findForUser'>,
    @Inject(ReservedAnimalViewLoader)
    private readonly views: Pick<ReservedAnimalViewLoader, 'load'>,
  ) {}

  async execute(input: CustomerAnimalRef): Promise<ReservedAnimalView> {
    const animal = await this.animals.findForUser(input.animalId, input.userId);
    if (animal === null) throw new AppError(ErrorCode.NOT_FOUND);
    return loadOneAnimalView(this.views, animal, 'customer');
  }
}
