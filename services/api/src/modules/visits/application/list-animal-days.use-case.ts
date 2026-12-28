import { Injectable } from '@nestjs/common';
import { notImplemented } from '@common/errors/not-implemented';
import type { ListAnimalDaysQuery } from './list-animal-days-query.type';

/**
 * The carcass days of the animal's vendor (animals.md §4.3).
 * Stub: answers NOT_IMPLEMENTED until #167's logic lands.
 */
@Injectable()
export class ListAnimalDaysUseCase {
  execute(input: ListAnimalDaysQuery): Promise<never> {
    return notImplemented('#167', input);
  }
}
