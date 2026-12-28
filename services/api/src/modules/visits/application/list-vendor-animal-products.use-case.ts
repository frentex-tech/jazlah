import { Injectable } from '@nestjs/common';
import { notImplemented } from '@common/errors/not-implemented';

/**
 * The vendor's active carcass products and their sizes, for the register form (animals.md §4.1).
 * Stub: answers NOT_IMPLEMENTED until #167's logic lands.
 */
@Injectable()
export class ListVendorAnimalProductsUseCase {
  execute(vendorId: string): Promise<never> {
    return notImplemented('#167', vendorId);
  }
}
