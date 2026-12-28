import { Injectable } from '@nestjs/common';
import { notImplemented } from '@common/errors/not-implemented';
import type { LinkAnimalOccasionCommand } from './link-animal-occasion-command.type';

/**
 * Links a platform-vendor animal to an open occasion request (animals.md §4.4).
 * Stub: answers NOT_IMPLEMENTED until #167's logic lands.
 */
@Injectable()
export class LinkAnimalOccasionUseCase {
  execute(input: LinkAnimalOccasionCommand): Promise<never> {
    return notImplemented('#167', input);
  }
}
