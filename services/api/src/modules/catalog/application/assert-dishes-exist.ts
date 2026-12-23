import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { DishRepository } from '../domain/ports/dish.repository.port';

/**
 * NOT_FOUND unless every dish exists, active or not; `details.field` is the request path
 * of the first unknown one (`fieldOf(index)`: `dishId`, `cookOptions.<i>.dishId`), as
 * VALIDATION_FAILED names its fields.
 */
export async function assertDishesExist(
  ids: readonly string[],
  dishes: DishRepository,
  fieldOf: (index: number) => string,
): Promise<void> {
  if (ids.length === 0) {
    return;
  }
  const found = new Set((await dishes.findByIds(ids)).map((dish) => dish.id));
  const missing = ids.findIndex((id) => !found.has(id));
  if (missing !== -1) {
    throw new AppError(ErrorCode.NOT_FOUND, {
      details: { field: fieldOf(missing) },
    });
  }
}
