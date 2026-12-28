import { Injectable } from '@nestjs/common';
import { notImplemented } from '@common/errors/not-implemented';
import type { CustomerAnimalRef } from './customer-animal-ref.type';

/**
 * The customer cancels an animal; a paid deposit is forfeited (animals.md §4.2).
 * Stub: answers NOT_IMPLEMENTED until #167's logic lands.
 */
@Injectable()
export class CancelMyReservedAnimalUseCase {
  execute(input: CustomerAnimalRef): Promise<never> {
    return notImplemented('#167', input);
  }
}
