import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { OccasionAdminQuote } from './occasion-admin-quote.type';
import type { OccasionLinkedAnimal } from './occasion-linked-animal.type';
import type { OccasionRequestLine } from './occasion-request-line.type';

/**
 * A request with a linked animal is quoted only with the animal in it (animals.md §4.4,
 * A2): one line of the animal's product and size, quantity 1, at its agreed price, else
 * OCCASION_QUOTE_ANIMAL_MISSING. Nothing to check without an animal.
 *
 * ASSUMPTION: the admin quote has one `carcassUnit` for every line (contract §4.2), so "at
 * the agreed price" means `carcassUnit` equals `agreedPrice`.
 */
export function assertOccasionQuoteHasAnimal(
  lines: readonly OccasionRequestLine[],
  quote: OccasionAdminQuote,
  animal: OccasionLinkedAnimal | null,
): void {
  if (animal === null) return;
  const included =
    quote.carcassUnit.equals(animal.agreedPrice) &&
    lines.some(
      (line) =>
        line.productId === animal.product.id &&
        line.sizeId === animal.size.id &&
        line.quantity === 1,
    );
  if (!included) throw new AppError(ErrorCode.OCCASION_QUOTE_ANIMAL_MISSING);
}
