import { Injectable } from '@nestjs/common';
import { notImplemented } from '@common/errors/not-implemented';
import type { VendorAnimalRef } from './vendor-animal-ref.type';

/**
 * One of the vendor's animals (animals.md §4.1).
 * Stub: answers NOT_IMPLEMENTED until #167's logic lands.
 */
@Injectable()
export class GetVendorReservedAnimalUseCase {
  execute(input: VendorAnimalRef): Promise<never> {
    return notImplemented('#167', input);
  }
}
