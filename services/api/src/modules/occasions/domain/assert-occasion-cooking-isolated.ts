import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';

/**
 * A request's lines are all cooked or none is (the cart's rule, kitchens contract D-2: one
 * shipment leaves from one place, a kitchen job holds only cooked lines). Otherwise
 * COOKING_CART_ISOLATED with `details.lineIndex`, the first line unlike the first.
 */
export function assertOccasionCookingIsolated(
  lines: readonly Readonly<{ cookDishId: string | null }>[],
): void {
  const cooked = lines[0]?.cookDishId != null;
  const lineIndex = lines.findIndex(
    (line) => (line.cookDishId !== null) !== cooked,
  );
  if (lineIndex !== -1) {
    throw new AppError(ErrorCode.COOKING_CART_ISOLATED, {
      details: { lineIndex },
    });
  }
}
