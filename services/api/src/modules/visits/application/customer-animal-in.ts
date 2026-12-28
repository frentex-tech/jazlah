import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { ReservedAnimal } from '../domain/reserved-animal.type';
import type { ReservedAnimalStatus } from '../domain/reserved-animal-status.type';

/**
 * The customer's own animal in one of `statuses` (animals.md §4.3): NOT_FOUND
 * (`details.resource = animal`) for none or another customer's, ANIMAL_STATUS_CONFLICT
 * (`details.status`) in any other status.
 */
export function customerAnimalIn(
  animal: ReservedAnimal | null,
  userId: string,
  statuses: readonly ReservedAnimalStatus[],
): ReservedAnimal {
  if (animal === null || animal.userId !== userId) {
    throw new AppError(ErrorCode.NOT_FOUND, {
      details: { resource: 'animal' },
    });
  }
  if (!statuses.includes(animal.status)) {
    throw new AppError(ErrorCode.ANIMAL_STATUS_CONFLICT, {
      details: { status: animal.status },
    });
  }
  return animal;
}
