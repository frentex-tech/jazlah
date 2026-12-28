import { Injectable } from '@nestjs/common';
import { notImplemented } from '@common/errors/not-implemented';
import type { ListMyReservedAnimalsQuery } from './list-my-reserved-animals-query.type';

/**
 * One page of the customer's animals, «مواشيّ» (animals.md §4.2).
 * Stub: answers NOT_IMPLEMENTED until #167's logic lands.
 */
@Injectable()
export class ListMyReservedAnimalsUseCase {
  execute(input: ListMyReservedAnimalsQuery): Promise<never> {
    return notImplemented('#167', input);
  }
}
