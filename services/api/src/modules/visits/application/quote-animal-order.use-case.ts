import { Injectable } from '@nestjs/common';
import { notImplemented } from '@common/errors/not-implemented';
import type { QuoteAnimalOrderCommand } from './quote-animal-order-command.type';

/**
 * Prices an animal order without creating anything (animals.md §4.3).
 * Stub: answers NOT_IMPLEMENTED until #167's logic lands.
 */
@Injectable()
export class QuoteAnimalOrderUseCase {
  execute(input: QuoteAnimalOrderCommand): Promise<never> {
    return notImplemented('#167', input);
  }
}
