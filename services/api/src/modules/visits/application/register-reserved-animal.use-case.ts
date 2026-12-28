import { Injectable } from '@nestjs/common';
import { notImplemented } from '@common/errors/not-implemented';
import type { RegisterReservedAnimalCommand } from './register-reserved-animal-command.type';

/**
 * The vendor registers an animal from a `checked_in` or `completed` booking (animals.md §4.1).
 * Stub: answers NOT_IMPLEMENTED until #167's logic lands.
 */
@Injectable()
export class RegisterReservedAnimalUseCase {
  execute(input: RegisterReservedAnimalCommand): Promise<never> {
    return notImplemented('#167', input);
  }
}
