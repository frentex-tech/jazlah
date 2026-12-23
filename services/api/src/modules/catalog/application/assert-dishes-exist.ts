import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { DishRepository } from '../domain/ports/dish.repository.port';

/** NOT_FOUND (`details.dishId`, the first unknown) unless every dish exists, active or not. */
export async function assertDishesExist(
  ids: readonly string[],
  dishes: DishRepository,
): Promise<void> {
  if (ids.length === 0) {
    return;
  }
  const found = new Set((await dishes.findByIds(ids)).map((dish) => dish.id));
  const missing = ids.find((id) => !found.has(id));
  if (missing !== undefined) {
    throw new AppError(ErrorCode.NOT_FOUND, { details: { dishId: missing } });
  }
}
