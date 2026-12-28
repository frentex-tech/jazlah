import { Injectable } from '@nestjs/common';
import { notImplemented } from '@common/errors/not-implemented';
import type { CustomerAnimalRef } from './customer-animal-ref.type';

/**
 * The cut, packaging, exclusion and fulfilment choices of the animal's product (animals.md §4.3).
 * Stub: answers NOT_IMPLEMENTED until #167's logic lands.
 */
@Injectable()
export class GetAnimalOptionsUseCase {
  execute(input: CustomerAnimalRef): Promise<never> {
    return notImplemented('#167', input);
  }
}
