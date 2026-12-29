import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Money } from '@common/money/money';
import type { OccasionLinkedAnimal } from './occasion-linked-animal.type';
import { occasionPrepaid } from './occasion-prepaid';

/**
 * A request's quote must leave something to pay after its linked animal's deposit and
 * credit (animals.md §4.4, #1068): a quote at or under them would leave the customer no
 * payment to make, so the request could never move. OCCASION_QUOTE_COVERED_BY_ANIMAL
 * then, with `details.prepaidHalalas`; the admin adds the occasion's other lines.
 */
export function assertOccasionQuoteNotCovered(
  quoted: Money,
  animal: OccasionLinkedAnimal | null,
): void {
  const prepaid = occasionPrepaid(animal);
  if (animal !== null && !quoted.isGreaterThan(prepaid))
    throw new AppError(ErrorCode.OCCASION_QUOTE_COVERED_BY_ANIMAL, {
      details: { prepaidHalalas: prepaid.halalas },
    });
}
