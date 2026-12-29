import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';

type CheckedLine = Readonly<{
  cookDishId: string | null;
  names?: Readonly<{ reservedAnimalId?: string }>;
}>;

/**
 * A request's lines are all cooked or none is (the cart's rule, kitchens contract D-2: one
 * shipment leaves from one place, a kitchen job holds only cooked lines). Otherwise
 * OCCASION_COOKING_MIXED with `details.lineIndex`, the first line unlike the first. A
 * linked animal's line (`names.reservedAnimalId`, added by the quote) is left out: a cooked
 * occasion may take the customer's own animal (manager decision, P5U2-1).
 */
export function assertOccasionCookingIsolated(
  lines: readonly CheckedLine[],
): void {
  const isAnimal = (line: CheckedLine) =>
    line.names?.reservedAnimalId !== undefined;
  const cooked = lines.find((line) => !isAnimal(line))?.cookDishId != null;
  const lineIndex = lines.findIndex(
    (line) => !isAnimal(line) && (line.cookDishId !== null) !== cooked,
  );
  if (lineIndex !== -1) {
    throw new AppError(ErrorCode.OCCASION_COOKING_MIXED, {
      details: { lineIndex },
    });
  }
}
