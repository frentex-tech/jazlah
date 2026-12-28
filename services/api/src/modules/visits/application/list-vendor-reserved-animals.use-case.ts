import { Injectable } from '@nestjs/common';
import { notImplemented } from '@common/errors/not-implemented';
import type { ListVendorReservedAnimalsQuery } from './list-vendor-reserved-animals-query.type';

/**
 * One page of the vendor's animals (animals.md §4.1).
 * Stub: answers NOT_IMPLEMENTED until #167's logic lands.
 */
@Injectable()
export class ListVendorReservedAnimalsUseCase {
  execute(input: ListVendorReservedAnimalsQuery): Promise<never> {
    return notImplemented('#167', input);
  }
}
