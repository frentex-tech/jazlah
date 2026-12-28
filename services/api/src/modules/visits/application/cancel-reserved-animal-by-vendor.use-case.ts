import { Injectable } from '@nestjs/common';
import { notImplemented } from '@common/errors/not-implemented';
import type { CancelReservedAnimalByVendorCommand } from './cancel-reserved-animal-by-vendor-command.type';

/**
 * The vendor cancels an animal; a paid deposit is refunded in full (animals.md §4.1).
 * Stub: answers NOT_IMPLEMENTED until #167's logic lands.
 */
@Injectable()
export class CancelReservedAnimalByVendorUseCase {
  execute(input: CancelReservedAnimalByVendorCommand): Promise<never> {
    return notImplemented('#167', input);
  }
}
